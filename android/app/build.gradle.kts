import groovy.json.JsonSlurper

plugins {
  id("com.android.application")
  id("org.jetbrains.kotlin.android")
  id("com.margelo.nitroui")
}

val appRoot = rootDir.parentFile
val nitroPackages = JsonSlurper().parse(file("../../.nitro/android/packages.json")) as Map<*, *>
val buildConfigJson = providers.exec {
  workingDir = appRoot
  commandLine(nitroPackages["bun"] as String, "scripts/generate-config.ts", "--json")
}.standardOutput.asText.get()
val appBuild = JsonSlurper().parseText(buildConfigJson) as Map<*, *>
val appEnv = appBuild["env"] as Map<*, *>
val isFossBuild = providers.gradleProperty("foss").map { it.toBoolean() }.getOrElse(false)
val abis = providers.gradleProperty("nitroUIAbis").getOrElse("arm64-v8a,x86_64").split(",")
// AGP can't build an app bundle while APK splits are on (https://issuetracker.google.com/402800800)
val isBundling = gradle.startParameter.taskNames.any { it.substringAfterLast(":").startsWith("bundle") }
val releaseKeystore = file("jellify.keystore")
val releaseKeystorePassword: String? = System.getenv("KEYSTORE_PASSWORD")
val releaseKeyAlias: String? = System.getenv("KEY_ALIAS")
val releaseKeyPassword: String? = System.getenv("KEY_PASSWORD")
val releaseKeystoreConfigured = releaseKeystore.exists() &&
  !releaseKeystorePassword.isNullOrEmpty() && !releaseKeyAlias.isNullOrEmpty() && !releaseKeyPassword.isNullOrEmpty()

android {
  namespace = "com.jellify"
  compileSdk = 36
  ndkVersion = "29.0.14206865"
  defaultConfig {
    applicationId = "com.cosmonautical.jellify"
    minSdk = 26
    targetSdk = 36
    versionCode = ((appBuild["buildNumbers"] as Map<*, *>)["android"] as Number).toInt()
    versionName = appBuild["version"] as String
    for ((key, value) in appEnv) {
      if (!Regex("[A-Za-z_][A-Za-z0-9_]*").matches(key as String)) continue
      val escaped = (value as String).replace("\\", "\\\\").replace("\"", "\\\"").replace("\n", "\\n")
      buildConfigField("String", key, "\"$escaped\"")
    }
    // Splits pick the APKs' ABIs. A bundle would otherwise include every ABI a dependency ships,
    // even ones the app has no libraries for.
    ndk.abiFilters.clear()
    if (isBundling) ndk.abiFilters.addAll(abis)
  }
  splits {
    abi {
      reset()
      isEnable = !isBundling
      isUniversalApk = !providers.gradleProperty("nitroUIAbis").isPresent
      include(*abis.toTypedArray())
    }
  }
  buildFeatures {
    buildConfig = true
  }
  signingConfigs {
    getByName("debug") {
      storeFile = file("debug.keystore")
      storePassword = "android"
      keyAlias = "androiddebugkey"
      keyPassword = "android"
    }
    create("release") {
      if (releaseKeystoreConfigured) {
        println("Using release keystore")
        storeFile = releaseKeystore
        storePassword = releaseKeystorePassword
        keyAlias = releaseKeyAlias
        keyPassword = releaseKeyPassword
      } else {
        println("Using debug keystore")
        storeFile = file("debug.keystore")
        storePassword = "android"
        keyAlias = "androiddebugkey"
        keyPassword = "android"
      }
    }
  }
  buildTypes {
    getByName("debug") {
      signingConfig = signingConfigs.getByName("debug")
    }
    getByName("release") {
      isMinifyEnabled = true
      isShrinkResources = true
      proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
      // F-Droid signs with its own key, so FOSS builds stay unsigned unless a release keystore is configured.
      signingConfig = if (isFossBuild && !releaseKeystoreConfigured) null else signingConfigs.getByName("release")
    }
  }
  if (isFossBuild) {
    sourceSets.getByName("release").manifest.srcFile("src/foss/AndroidManifest.xml")
  }
}

dependencies {
  val runtime = project(":runtime")
  implementation(runtime)
  implementation("com.tencent:mmkv-shared:2.4.2")
  implementation("io.sentry:sentry-android-core:8.66.0")
}

if (isFossBuild) {
  val expected = mapOf("IS_FOSS_BUILD" to "true", "OTA_UPDATE_ENABLED" to "false")
  val mismatched = expected.filter { (key, value) -> appEnv[key] != value }
  if (mismatched.isNotEmpty()) {
    throw GradleException(
      "FOSS build (-Pfoss=true) needs ${expected.map { (key, value) -> "$key=$value" }.joinToString(", ")} in .env, " +
        "but found ${mismatched.map { (key, _) -> "$key=${appEnv[key]}" }.joinToString(", ")}. " +
        "Build with `bundle exec fastlane fdroid`, which sets them."
    )
  }
  configurations.configureEach {
    exclude(group = "com.android.installreferrer")
  }
}
