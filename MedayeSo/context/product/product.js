import axios from 'axios';
import { URL } from '../../constants/constant';

export const StartProductTransaction = async data => {
  try {
    let response = await axios.post(`${URL}/api/start-product-plan`, data);
    //console.log(response);
    if (response.status == 201) {
      console.log(response.data);
      return response.data;
    }
    return false;
  } catch (err) {
    console.log(err.response.data);
    return false;
  }
};

export const GetAllProduct = async () => {
  try {
    let response = await axios.get(`${URL}/api/products`);
    // console.log(response);
    if (response.status == 200) {
      return response.data;
    }
    return false;
  } catch (err) {
    console.log(err.response.data);
    return false;
  }
};

export const GetAllCategory = async () => {
  try {
    let response = await axios.get(`${URL}/api/get-category`);
    console.log(response);
    if (response.status == 200) {
      return response.data;
    }
    return false;
  } catch (err) {
    console.log(err.response);
    return false;
  }
};

export const GetAllProductTransaction = async () => {
  try {
    let response = await axios.get(`${URL}/api/get-product-transaction-report`);
    console.log(response);
    if (response.status == 200) {
      return response.data;
    }
    return false;
  } catch (err) {
    console.log(err.response.data);
    return false;
  }
};

export const SwapProduct = async (id, data) => {
  try {
    let response = await axios.post(`${URL}/api/swap-product/${id}`, data);
    if (response.status == 200) {
      return response.data;
    }
    return false;
  } catch (err) {
    console.log(err?.response?.data);
    return false;
  }
};

export const ManualDebitProduct = async data => {
  try {
    let response = await axios.post(`${URL}/api/products/manual-debit`, data);
    if (response.status === 200) {
      return response.data;
    }
    return false;
  } catch (err) {
    console.log(err?.response?.data);
    return err?.response?.data ?? false;
  }
};

export const TriggerProductDeductions = async () => {
  try {
    let response = await axios.post(`${URL}/api/products/trigger-deductions`);
    if (response.status == 200) {
      return response.data;
    }
    return false;
  } catch (err) {
    console.log(err?.response?.data);
    return false;
  }
};

export const CancelProductTransaction = async id => {
  try {
    let response = await axios.put(`${URL}/api/product-cancel/${id}`);
    if (response.status == 200) {
      return response.data;
    }
    return false;
  } catch (err) {
    console.log(err.response.data);
    return false;
  }
};

export const GetTransactionDetailOfProduct = async id => {
  try {
    let response = await axios.get(
      `${URL}/api/get-product-transaction-details/${id}`,
    );
    if (response.status == 200) {
      return response.data;
    }
    return false;
  } catch (err) {
    console.log();
  }
};
