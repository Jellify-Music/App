-keep class com.jellify.BuildConfig { *; }

-keep class * extends androidx.room.RoomDatabase { void <init>(); }

-keep class * extends com.margelo.nitro.core.HybridObject { <init>(...); }
