const { withEntitlementsPlist } = require("expo/config-plugins");

// expo-widgets añade `aps-environment` incondicionalmente (bug: ignora
// `enablePushNotifications`, ver node_modules/expo-widgets/plugin/build/ios/withPushNotifications.js).
// Esta app no usa Live Activities con push remoto, y las cuentas de
// Apple Developer personales no soportan esa capability — la quitamos.
module.exports = function withoutPushEntitlement(config) {
  return withEntitlementsPlist(config, (mod) => {
    delete mod.modResults["aps-environment"];
    return mod;
  });
};
