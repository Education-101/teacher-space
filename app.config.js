const fs = require('fs');
const path = require('path');

/**
 * app.json plus the Firebase file Android needs for push notifications.
 * It is used only once it exists: put google-services.json (from the Firebase
 * console, for this app's package) next to this file, or give EAS its path in
 * the GOOGLE_SERVICES_JSON file variable. Without it the app builds and runs,
 * with only the in-app notification list.
 */
module.exports = ({ config }) => {
  const local = path.join(__dirname, 'google-services.json');
  const googleServicesFile = process.env.GOOGLE_SERVICES_JSON || (fs.existsSync(local) ? './google-services.json' : undefined);
  return {
    ...config,
    android: { ...config.android, ...(googleServicesFile ? { googleServicesFile } : {}) },
  };
};
