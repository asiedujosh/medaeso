import React, { createContext, useState, useEffect } from 'react';
import {
  Initiate,
  Verify,
  Verify_Status,
  Test_Verify,
  Get_All_Users,
  Deactivate_User,
  Reactivate_User,
  CancelAndReactivate,
  CheckClientExists,
  Delete_User,
  Update_Customer,
} from './initiate';

export const InitiateApiData = createContext();

const InitiateApiDataProvider = props => {
  const [users, setUsers] = useState([]);
  const [activeUsers, setActiveUsers] = useState([]);
  const [loading, setLoading] = useState(false);

  const ProcessInitiate = async inputData => {
    try {
      const response = await Initiate(inputData);
      console.log(response);
      if (response?.success) {
        switch (response.message) {
          case 'Customer is already preapproved':
            return {
              status: false,
              alert: true,
              message: response.message,
            };

          case 'Request received! Pending preapproval':
            return {
              status: true,
              alert: false,
              // Capture the type here (OTP or USSD)
              type: response.data?.verificationType,
              message: response.message,
            };

          default:
            break;
        }
      }
    } catch (error) {
      console.error('API Error:', error);
    }

    return {
      status: false,
      alert: true,
      message: 'Something went wrong, please try again',
    };
  };

  const ProcessVerifyStatus = async data => {
    let response = await Verify_Status(data);
    if (response) {
      console.log(response);
      return true;
    }

    return false;
  };

  const ProcessCancelAndReactivate = async formData => {
    try {
      const response = await CancelAndReactivate(formData);
      if (response?.success) {
        return {
          success:          true,
          phone:            response.phone,
          verificationType: response.verificationType ?? 'USSD',
          otpPrefix:        response.otpPrefix ?? null,
        };
      }
      return { success: false, message: response?.message ?? 'Reactivation failed.' };
    } catch (error) {
      console.error('CancelAndReactivate error:', error);
      return { success: false, message: 'An unexpected error occurred.' };
    }
  };

  const ProcessVerifyPreapprovedOtp = async (phone, otpInput) => {
    try {
      // Uses the existing /api/verify endpoint with the correct field name (otp_input)
      const response = await Verify({ phone, otp_input: otpInput });
      if (response?.success) {
        return { success: true };
      }
      return { success: false, message: response?.message ?? 'Verification failed.' };
    } catch (error) {
      console.error('VerifyPreapprovedOtp error:', error);
      return { success: false, message: 'An unexpected error occurred.' };
    }
  };

  const ProcessCheckClientExists = async msisdn => {
    try {
      const response = await CheckClientExists(msisdn);
      return response; // { exists: bool, status, client_name }
    } catch (error) {
      console.error('CheckClientExists error:', error);
      return { exists: false };
    }
  };

  const ProcessTestVerify = async data => {
    let response = await Test_Verify(data);
    if (response) {
      console.log(response);
      return true;
    }
    return false;
  };

  const ProcessGetAllUsers = async () => {
    setLoading(true); // Assuming you have a loading state

    try {
      let response = await Get_All_Users();

      if (response && response.success && response.data) {
        console.log('Data fetched:', response.data);

        // 1. Map the data into the format you want first
        const formattedUsers = response.data.map(item => ({
          id: item.id,
          created_at: item.date_created,
          staff_id: item.user_id,
          client_name: item.client_name,
          client_phone: item.client_phone, // Make sure this matches your API key
          network: item.network,
          status: item.status,
          added_by: item.added_by,
        }));

        // 2. Set the state ONCE with the whole array
        setUsers(formattedUsers);
      } else {
        setUsers([]);
        console.log('No users found or response failed');
      }
    } catch (error) {
      console.log('An error occurred fetching all users:', error);
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  const ProcessDeactivateUser = async id => {
    let response = await Deactivate_User(id);
    if (response) {
      console.log(response);
    } else {
      console.log('An error occured deactivating user');
    }
  };

  const ProcessReactivateUser = async id => {
    let response = await Reactivate_User(id);
    if (response) {
      console.log(response);
    } else {
      console.log('An error occured during reactivation');
    }
  };

  const ProcessDeleteUser = async id => {
    let response = await Delete_User(id);

    if (response) {
      setUsers(prevUsers => prevUsers.filter(user => user.id !== id));
      return true;
    } else {
      console.log('An error occurred during deletion');
      return false;
    }
  };

  const ProcessUpdateCustomer = async (id, data) => {
    try {
      const response = await Update_Customer(id, data);
      if (response?.success) {
        setUsers(prevUsers =>
          prevUsers.map(user =>
            user.id === id ? { ...user, ...data } : user,
          ),
        );
        return { success: true };
      }
      return { success: false, message: response?.message || 'Update failed' };
    } catch (error) {
      console.error('Update error:', error);
      return { success: false, message: 'Something went wrong' };
    }
  };

  return (
    <InitiateApiData.Provider
      value={{
        ProcessInitiate,
        ProcessVerifyStatus,
        ProcessCancelAndReactivate,
        ProcessVerifyPreapprovedOtp,
        ProcessCheckClientExists,
        ProcessGetAllUsers,
        ProcessDeactivateUser,
        ProcessReactivateUser,
        ProcessTestVerify,
        ProcessDeleteUser,
        ProcessUpdateCustomer,
        users,
        loading,
      }}
    >
      {props.children}
    </InitiateApiData.Provider>
  );
};

export default InitiateApiDataProvider;
