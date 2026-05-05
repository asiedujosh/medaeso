import * as Keychain from 'react-native-keychain';

const KEYCHAIN_KEY = 'auth';

/**
 * Save token + user data
 */
export const storeAuthData = async (token, user) => {
  try {
    await Keychain.setGenericPassword(
      KEYCHAIN_KEY,
      JSON.stringify({
        token: token,
        user: user,
      }),
    );
    return true;
  } catch (error) {
    console.log('Error saving to keychain:', error);
    return false;
  }
};

/**
 * Retrieve saved auth data
 */
export const getAuthData = async () => {
  try {
    const credentials = await Keychain.getGenericPassword();
    if (!credentials) return null;

    return JSON.parse(credentials.password);
  } catch (error) {
    console.log('Error reading from keychain:', error);
    return null;
  }
};

/**
 * Delete / Logout
 */
export const removeAuthData = async () => {
  try {
    await Keychain.resetGenericPassword();
    console.log('Stored token removed');
    return true;
  } catch (error) {
    console.log('Error removing keychain data:', error);
    return false;
  }
};
