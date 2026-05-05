import React, { createContext, useState } from 'react';
import Toast from 'react-native-toast-message';
import {
  CreatePlan,
  GetAllPlanTransaction,
  getTransactionDetailOfPlan,
  ManualDebitPlan,
  CancelPlan,
  TriggerPlanDeductions,
  TriggerProductDeductions,
} from './service';

export const ServiceApiData = createContext();

const ServiceApiDataProvider = props => {
  const [transactions, setTransactions] = useState([]);
  const [transactionHistory, setTransactionHistory] = useState([]);
  const [stats, setStats] = useState(null);
  const [loadingTransactions, setLoadingTransactions] = useState(false);

  const ProcessCreatePlan = async data => {
    let response = await CreatePlan(data);
    if (response) {
      // Refresh transactions after creating a new plan
      ProcessGetAllTransaction();
      return true;
    }
    return false;
  };

  const ProcessGetAllTransaction = async () => {
    setLoadingTransactions(true);
    try {
      let response = await GetAllPlanTransaction();
      if (response && response.data) {
        setTransactions(response.data.transactions);
        setStats(response.data.stats);
        return response.data;
      }
    } catch (error) {
      console.error('Fetch Error:', error);
    } finally {
      setLoadingTransactions(false);
    }
  };

  const ProcessTriggerDeductions = async () => {
    try {
      const [planResult, productResult] = await Promise.all([
        TriggerPlanDeductions(),
        TriggerProductDeductions(),
      ]);

      if (planResult || productResult) {
        await ProcessGetAllTransaction();
        return {
          success: true,
          plans: planResult,
          products: productResult,
        };
      }
      return { success: false };
    } catch (error) {
      console.error('Deduction trigger error:', error);
      return { success: false };
    }
  };

  const ProcessManualDebitPlan = async (planId, amount, nextPaymentDate) => {
    try {
      const response = await ManualDebitPlan({
        plan_id:           planId,
        amount,
        next_payment_date: nextPaymentDate,
      });
      if (response && response.success) {
        await ProcessGetAllTransaction();
        return { success: true, data: response };
      }
      return { success: false, message: response?.message ?? 'Debit failed.' };
    } catch (error) {
      console.log('ManualDebitPlan error:', error);
      return { success: false, message: 'An unexpected error occurred.' };
    }
  };

  const ProcessCancelPlan = async planId => {
    try {
      const response = await CancelPlan(planId);
      if (response && response.status === 'success') {
        await ProcessGetAllTransaction();
        return { success: true, data: response };
      }
      return { success: false, message: response?.message ?? 'Cancellation failed.' };
    } catch (error) {
      console.log('CancelPlan error:', error);
      return { success: false, message: 'An unexpected error occurred.' };
    }
  };

  const ProcessGetTransactionDetailOfPlan = async id => {
    try {
      let response = await getTransactionDetailOfPlan(id);
      if (response) {
        console.log(response);
        setTransactionHistory(response.history);
      }
    } catch (error) {
      console.error('Fetch Error:', error);
    }
  };

  return (
    <ServiceApiData.Provider
      value={{
        ProcessCreatePlan,
        ProcessGetAllTransaction,
        ProcessGetTransactionDetailOfPlan,
        ProcessManualDebitPlan,
        ProcessCancelPlan,
        ProcessTriggerDeductions,
        transactions,
        transactionHistory,
        stats,
        loadingTransactions,
      }}
    >
      {props.children}
    </ServiceApiData.Provider>
  );
};

export default ServiceApiDataProvider;
