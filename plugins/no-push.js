const { withEntitlementsPlist } = require('expo/config-plugins');

// expo-notifications asks for remote push, which the store profile does not have. Reminders are local and work without it.
module.exports = (config) => withEntitlementsPlist(config, (c) => { delete c.modResults['aps-environment']; return c; });
