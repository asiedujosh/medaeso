import React, { createContext, useState, useEffect } from 'react';
import Toast from 'react-native-toast-message';
import {
  GetAllCategory,
  GetAllProduct,
  GetAllProductTransaction,
  SwapProduct,
  TriggerProductDeductions,
  ManualDebitProduct,
  CancelProductTransaction,
  StartProductTransaction,
  GetTransactionDetailOfProduct,
} from './product';

export const ProductApiData = createContext();

const ProductApiDataProvider = props => {
  const [productTransactions, setProductTransactions] = useState([]);
  const [productTransactionHistory, setProductTransactionHistory] = useState(
    [],
  );
  const [productStats, setProductStats] = useState(null);
  const [productList, setProductList] = useState([]);
  const [categoryList, setCategoryList] = useState([]);
  const [filterCategoryList, setFilterCategoryList] = useState([]);
  const [filterProductList, setFilterProductList] = useState([]);
  const [productLoadingTrans, setProductLoadingTrans] = useState(false);

  useEffect(() => {
    ProcessGetAllCategory();
  }, []);

  const ProcessGetAllProduct = async () => {
    let response = await GetAllProduct();
    if (response) {
      let newData = [];
      //console.log(response.data);
      setProductList(response.data);
      response.data.map(item =>
        newData.push({
          id: item.id,
          name: item.product_name,
          category: categoryList.find(item2 => item2.id == item.category)
            ?.category,
          description: item.description,
          price: item.price,
          image: item.image,
          hp_price: item.hp_price,
        }),
      );
      console.log(newData);
      setFilterProductList(newData);
    }
  };

  const ProcessGetAllCategory = async () => {
    let response = await GetAllCategory();
    if (response) {
      // console.log(response);
      setCategoryList(response);
      let newItems = ['All'];
      response.map(item => newItems.push(item.category));
      console.log(newItems);
      setFilterCategoryList(newItems);
    }
  };

  const ProcessStartProductTransaction = async data => {
    let response = await StartProductTransaction(data);
    if (response) {
      ProcessGetAllProductTransaction();
      return response.success;
    }
    return false;
  };

  const ProcessGetAllProductTransaction = async () => {
    setProductLoadingTrans(true);
    try {
      let response = await GetAllProductTransaction();
      if (response) {
        setProductTransactions(response.transactions);
        setProductStats(response.stats);
        //return response.data;
      }
    } catch (error) {
      console.error('Fetch Error:', error);
    } finally {
      setProductLoadingTrans(false);
    }
  };

  const ProcessGetTransactionDetailOfProduct = async id => {
    try {
      let response = await GetTransactionDetailOfProduct(id);
      if (response) {
        console.log(response);
        setProductTransactionHistory(response.history);
      }
    } catch (error) {
      console.error('Fetch Error:', error);
    }
  };

  const ProcessSwapProduct = async (id, data) => {
    try {
      let response = await SwapProduct(id, data);
      if (response) {
        await ProcessGetAllProductTransaction();
        return { success: true, data: response };
      }
      return { success: false };
    } catch (error) {
      console.log('Fetch Error:', error);
      return { success: false };
    }
  };

  const ProcessManualDebitProduct = async (productTransactionId, amount, nextPaymentDate) => {
    try {
      let response = await ManualDebitProduct({
        product_transaction_id: productTransactionId,
        amount,
        next_payment_date: nextPaymentDate,
      });
      if (response && response.success) {
        await ProcessGetAllProductTransaction();
        return { success: true, data: response };
      }
      return { success: false, message: response?.message ?? 'Debit failed.' };
    } catch (error) {
      console.log('ManualDebit Error:', error);
      return { success: false, message: 'An unexpected error occurred.' };
    }
  };

  const ProcessTriggerProductDeductions = async () => {
    try {
      let response = await TriggerProductDeductions();
      if (response) {
        await ProcessGetAllProductTransaction();
        return { success: true, data: response };
      }
      return { success: false };
    } catch (error) {
      console.log('Fetch Error:', error);
      return { success: false };
    }
  };

  const ProcessCancelProductTransaction = async id => {
    let response = await CancelProductTransaction(id);
    if (response) {
      return response.data;
    }
  };

  return (
    <ProductApiData.Provider
      value={{
        productList,
        filterProductList,
        categoryList,
        filterCategoryList,
        ProcessGetAllProduct,
        productLoadingTrans,
        ProcessGetAllProductTransaction,
        ProcessGetTransactionDetailOfProduct,
        ProcessCancelProductTransaction,
        ProcessStartProductTransaction,
        ProcessSwapProduct,
        ProcessManualDebitProduct,
        ProcessTriggerProductDeductions,
        productStats,
        productTransactions,
        productTransactionHistory,
      }}
    >
      {props.children}
    </ProductApiData.Provider>
  );
};

export default ProductApiDataProvider;
