import React, { createContext, useState } from 'react';
import { SignUp, Login, GetUserInfo } from './auth';
import {
  storeAuthData,
  getAuthData,
  removeAuthData,
} from '../../utils/auth-storage';

export const AuthApiData = createContext();

const AuthApiDataProvider = props => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userData, setUserData]               = useState({});
  const [authLoading, setAuthLoading]         = useState(true);

  // ─── Role derivation (security bridge) ───────────────────────────────────────
  // Number() coerces strings ("1") and undefined/null (→ NaN → 0) safely.
  // If role_id is missing or unrecognised we default to 0, which means:
  //   isAdmin → false (no accidental admin access)
  //   isStaff → true  (most restrictive view shown)
  const roleId  = Number(userData?.role_id) || 0;
  const isAdmin = roleId === 1;
  const isStaff = !isAdmin;

  // ─── Auth actions ─────────────────────────────────────────────────────────────

  const ProcessSignUp = async data => {
    const response = await SignUp(data);
    if (response) {
      setUserData(response.user);
      await storeAuthData(response.token, response.user);
      setIsAuthenticated(true);
      return true;
    }
  };

  const ProcessLogin = async data => {
    const response = await Login(data);
    if (response) {
      setUserData(response.user);
      await storeAuthData(response.token, response.user);
      setIsAuthenticated(true);
      return true;
    }
  };

  const processGetUserInfo = async id => {
    const response = await GetUserInfo(id);
    if (response) {
      setUserData(response.data);
    }
  };

  const processLogOut = () => {
    removeAuthData();
    setIsAuthenticated(false);
    setUserData({});
  };

  return (
    <AuthApiData.Provider
      value={{
        ProcessSignUp,
        ProcessLogin,
        processLogOut,
        processGetUserInfo,
        isAuthenticated,
        setIsAuthenticated,
        userData,
        authLoading,
        setAuthLoading,
        // Role helpers — consume these in components instead of re-deriving
        roleId,
        isAdmin,
        isStaff,
      }}
    >
      {props.children}
    </AuthApiData.Provider>
  );
};

export default AuthApiDataProvider;
