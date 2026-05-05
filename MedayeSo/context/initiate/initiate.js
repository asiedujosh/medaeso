import axios from 'axios';
import { URL } from '../../constants/constant';

export const Initiate = async data => {
  try {
    let response = await axios.post(`${URL}/api/initiate`, data);
    // console.log(response);
    if (response.status == 200) {
      return response.data;
    }
  } catch (err) {
    console.log(err);
    return false;
  }
};

export const Verify = async data => {
  try {
    let response = await axios.post(`${URL}/api/verify`, data);
    if (response.status == 200) {
      return response.data;
    }
  } catch (err) {
    console.log(err.response.data);
    return false;
  }
};

export const Test_Verify = async data => {
  try {
    let response = await axios.post(`${URL}/api/verify`, data);
    console.log(response);
    if (response.status == 200) {
      return response.data;
    }
  } catch (err) {
    console.log(err.response.data);
    return false;
  }
};

export const Verify_Status = async data => {
  try {
    let response = await axios.post(`${URL}/api/verify-status`, data);
    console.log(response);
    if (response.status == 200) {
      return response.data;
    }
  } catch (err) {
    console.log(err.response.data);
    return false;
  }
};

export const Get_All_Users = async () => {
  try {
    let response = await axios.get(`${URL}/api/get-all-users`);
    if (response.status == 200) {
      return response.data;
    }
  } catch (err) {
    console.log(err.response.data);
    return false;
  }
};

export const Deactivate_User = async id => {
  try {
    let response = await axios.post(`${URL}/api/deactivate-user/${id}`);
    if (response.status == 200) {
      return response.data;
    }
  } catch (err) {
    console.log(err.response.data);
    return false;
  }
};

export const Reactivate_User = async id => {
  try {
    let response = await axios.post(`${URL}/api/reactivate-user/${id}`);
    if (response.status == 200) {
      return response.data;
    }
  } catch (err) {
    console.log(err.response.data);
    return false;
  }
};

export const Delete_User = async id => {
  try {
    let response = await axios.delete(`${URL}/api/delete-user/${id}`);
    if (response.status == 200) {
      return response.data;
    }
  } catch (err) {
    console.log(err.response.data);
    return false;
  }
};

export const CancelAndReactivate = async data => {
  try {
    let response = await axios.post(`${URL}/api/clients/cancel-and-reactivate`, data);
    if (response.status === 200) {
      return response.data;
    }
    return false;
  } catch (err) {
    console.log(err?.response?.data);
    return err?.response?.data ?? false;
  }
};

export const CheckClientExists = async msisdn => {
  try {
    let response = await axios.get(`${URL}/api/clients/check-exists/${encodeURIComponent(msisdn)}`);
    if (response.status === 200) {
      return response.data;
    }
    return { exists: false };
  } catch (err) {
    console.log(err?.response?.data);
    return { exists: false };
  }
};

export const Update_Customer = async (id, data) => {
  try {
    let response = await axios.put(`${URL}/api/update-user/${id}`, data);
    if (response.status == 200) {
      return response.data;
    }
  } catch (err) {
    console.log(err.response?.data);
    return false;
  }
};
