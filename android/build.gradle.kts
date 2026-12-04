plugins {
  id("com.android.application") version "8.13.2" apply false
  id("com.android.library") version "8.13.2" apply false
  id("org.jetbrains.kotlin.android") version "2.2.0" apply false
}

subprojects {
  configurations.configureEach {
    resolutionStrategy.eachDependency {
      if (requested.group == "org.jetbrains.kotlinx" && requested.name.startsWith("kotlinx-serialization-")) {
        useVersion("1.8.1")
      }
    }
  }
}
