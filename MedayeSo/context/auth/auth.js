import axios from 'axios';
import { URL } from '../../constants/constant';

export const SignUp = async data => {
  try {
    let response = await axios.post(`${URL}/api/register`, data);
    if (response.status == 201) {
      console.log(response);
      return response.data;
    }
  } catch (err) {
    console.log(err.response.data);
    return false;
  }
};

export const Login = async data => {
  try {
    let response = await axios.post(`${URL}/api/login`, data);
    if (response.status == 200) {
      return response.data;
    }
  } catch (err) {
    console.log(err.response.data);
    return false;
  }
};

export const GetUserInfo = async id => {
  try {
    let response = await axios.get(`${URL}/api/get-user/${id}`);
    if (response.status == 200) {
      return response.data;
    }
  } catch (err) {
    console.log(err.response.data);
    return false;
  }
};
