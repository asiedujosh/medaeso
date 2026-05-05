import React, { useEffect, useContext } from 'react';
import {
  ImageBackground,
  View,
  ActivityIndicator,
  StatusBar,
} from 'react-native';
import { getAuthData } from '../utils/auth-storage';
import { AuthApiData } from '../context/auth/auth_context_api';
import { BACKGROUND_IMAGE } from '../constant/image_constant';
import { Styles } from './onboard/styles_onboard';

const AuthLoadingScreen = () => {
  const { setIsAuthenticated, setAuthLoading, processGetUserInfo } =
    useContext(AuthApiData);

  useEffect(() => {
    const checkToken = async () => {
      try {
        const credentials = await getAuthData();
        console.log(credentials);
        if (credentials.user) {
          // setUserData(credentials.user);
          processGetUserInfo(credentials.user.id);
          setIsAuthenticated(true);
        } else {
          setIsAuthenticated(false);
        }
      } catch (err) {
        console.log('Token check failed', err);
      }

      // Done checking
      setAuthLoading(false);
    };

    checkToken();
  }, []);

  return (
    <>
      <StatusBar translucent backgroundColor="transparent" />
      {/* <ImageBackground
        source={BACKGROUND_IMAGE}
        style={Styles.background}
        resizeMode="cover"
      ></ImageBackground> */}
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#0C0C0D" />
      </View>
    </>
  );
};

export default AuthLoadingScreen;
