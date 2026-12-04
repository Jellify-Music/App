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

android {
  namespace = "com.example.jellify"
  compileSdk = 36
  ndkVersion = "29.0.14206865"
  defaultConfig {
    applicationId = "com.cosmonautical.jellify.nitro"
    minSdk = 26
    targetSdk = 36
    versionCode = ((appBuild["buildNumbers"] as Map<*, *>)["android"] as Number).toInt()
    versionName = appBuild["version"] as String
    for ((key, value) in appEnv) {
      if (!Regex("[A-Za-z_][A-Za-z0-9_]*").matches(key as String)) continue
      val escaped = (value as String).replace("\\", "\\\\").replace("\"", "\\\"").replace("\n", "\\n")
      buildConfigField("String", key, "\"$escaped\"")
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
  }
  buildTypes {
    getByName("debug") {
      signingConfig = signingConfigs.getByName("debug")
    }
    getByName("release") {
      isMinifyEnabled = true
      isShrinkResources = true
      proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"))
      // Caution! In production, you need to generate your own keystore file.
      // See https://developer.android.com/studio/publish/app-signing.
      signingConfig = signingConfigs.getByName("debug")
    }
  }
}

dependencies {
  val runtime = project(":runtime")
  implementation(runtime)
}
