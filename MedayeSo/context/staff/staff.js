import axios from 'axios';
import { URL } from '../../constants/constant';

export const Get_All_Staff = async () => {
  try {
    let response = await axios.get(`${URL}/api/get-all-staff`);
    if (response.status == 200) {
      return response.data;
    }
  } catch (err) {
    console.log(err);
    return false;
  }
};
