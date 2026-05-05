import axios from 'axios';
import { URL } from '../../constants/constant';

export const CreatePlan = async data => {
  try {
    let response = await axios.post(`${URL}/api/start-plan`, data);
    if (response.status == 201) {
      return response.data;
    }
    return false;
  } catch (err) {
    console.log(err.response.data);
    return false;
  }
};

export const GetAllPlanTransaction = async () => {
  try {
    let response = await axios.get(`${URL}/api/get-transaction-report`);
    //console.log(response);
    if (response.status == 200) {
      return response;
    }
    return false;
  } catch (err) {
    console.log(err.response.data);
    return false;
  }
};

export const TriggerPlanDeductions = async () => {
  try {
    let response = await axios.post(`${URL}/api/plans/trigger-deductions`);
    if (response.status === 200) {
      return response.data;
    }
    return false;
  } catch (err) {
    console.log(err?.response?.data);
    return false;
  }
};

export const TriggerProductDeductions = async () => {
  try {
    let response = await axios.post(`${URL}/api/products/trigger-deductions`);
    if (response.status === 200) {
      return response.data;
    }
    return false;
  } catch (err) {
    console.log(err?.response?.data);
    return false;
  }
};

export const ManualDebitPlan = async data => {
  try {
    let response = await axios.post(`${URL}/api/plans/manual-debit`, data);
    if (response.status === 200) {
      return response.data;
    }
    return false;
  } catch (err) {
    console.log(err?.response?.data);
    return err?.response?.data ?? false;
  }
};

export const CancelPlan = async id => {
  try {
    let response = await axios.put(`${URL}/api/plans/cancel/${id}`);
    if (response.status === 200) {
      return response.data;
    }
    return false;
  } catch (err) {
    console.log(err?.response?.data);
    return false;
  }
};

export const getTransactionDetailOfPlan = async id => {
  try {
    let response = await axios.get(`${URL}/api/get-plan-details/${id}`);
    //console.log(response);
    if (response.status == 200) {
      return response.data;
    }
    return false;
  } catch (err) {
    console.log();
  }
};
