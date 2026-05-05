import axios from 'axios';
import { URL } from '../../constants/constant';

export const Get_All_Package = async () => {
  try {
    let response = await axios.get(`${URL}/api/get-package`);
    if (response.status == 200) {
      return response;
    }
    return false;
  } catch (err) {
    console.log(err);
    return false;
  }
};

export const Update_Package = async (id, data) => {
  try {
    let response = await axios.put(`${URL}/api/update-package/${id}`, data);
    console.log(response);
    if (response.status == 200) {
      return response;
    }
    return false;
  } catch (err) {
    console.log(err.response.data);
    return false;
  }
};
