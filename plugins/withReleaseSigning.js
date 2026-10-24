// Expo config plugin: signs release builds with a keystore kept OUTSIDE the repo.
// Reads MEDVAULT_UPLOAD_* from Gradle properties (~/.gradle/gradle.properties or -P flags).
// When they are missing, the generated project keeps the debug signing so anyone can build.
const { withAppBuildGradle } = require('expo/config-plugins');

const MARKER = '// medvault-release-signing';

const SIGNING_CONFIG = `
    release {
        if (project.hasProperty('MEDVAULT_UPLOAD_STORE_FILE')) {
            storeFile file(MEDVAULT_UPLOAD_STORE_FILE)
            storePassword MEDVAULT_UPLOAD_STORE_PASSWORD
            keyAlias MEDVAULT_UPLOAD_KEY_ALIAS
            keyPassword MEDVAULT_UPLOAD_KEY_PASSWORD
        }
    }`;

function withReleaseSigning(config) {
  return withAppBuildGradle(config, mod => {
    let gradle = mod.modResults.contents;
    if (gradle.includes(MARKER)) return mod;
    // 1. Add the release signing config next to the debug one.
    gradle = gradle.replace(/signingConfigs\s*\{/, `signingConfigs { ${MARKER}${SIGNING_CONFIG}`);
    // 2. Use it for the release build type when the keystore properties exist.
    gradle = gradle.replace(
      /(buildTypes\s*\{[\s\S]*?release\s*\{[\s\S]*?)signingConfig signingConfigs\.debug/,
      `$1signingConfig project.hasProperty('MEDVAULT_UPLOAD_STORE_FILE') ? signingConfigs.release : signingConfigs.debug`,
    );
    mod.modResults.contents = gradle;
    return mod;
  });
}

module.exports = withReleaseSigning;
