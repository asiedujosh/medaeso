import React, { useContext } from 'react';
import 'react-native-gesture-handler';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { AuthApiData } from './context/auth/auth_context_api';
import AuthLoadingScreen from './pages/auth_check';
import SavingsForm from './pages/saving_form';
import HomeCat from './pages/dashboard';
import Home from './pages/home';
import CustomerList from './pages/customer_list';
import CustomerProfile from './pages/custom_profile';
import StaffList from './pages/staff_list';
import ProductDetail from './pages/product_detail';
import ApplianceList from './pages/appliance_list';
import TransactionView from './pages/transaction_view';
import ProductTransactionView from './pages/product_transaction_view';
import TransactionDetails from './pages/transaction_details';
import PackageSettings from './pages/package_settings';
import ProductTransactionDetails from './pages/product_transaction_details';
import AddProduct from './pages/add_product';
import StaffInfo from './pages/staff_info';
import EditCustomer from './pages/edit_customer';
import AllTransactions from './pages/all_transactions';
import SecurityScreen from './pages/security_screen';

const Stack = createStackNavigator();

const App = () => {
  const { isAuthenticated, authLoading } = useContext(AuthApiData);

  return (
    <NavigationContainer>
      <Stack.Navigator>
        {authLoading ? (
          // Still checking token — show loader
          <Stack.Screen
            name="Loading"
            component={AuthLoadingScreen}
            options={{ headerShown: false }}
          />
        ) : isAuthenticated ? (
          // Authenticated — show Home
          <Stack.Screen
            name="Dashboard"
            component={HomeCat}
            options={{ headerShown: false }}
          />
        ) : (
          // 🚪 Not authenticated — show Onboard
          <Stack.Screen
            name="Home"
            component={Home}
            options={{ headerShown: false }}
          />
        )}
        <Stack.Screen
          name="SavingForm"
          component={SavingsForm}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="CustomerList"
          component={CustomerList}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="CustomerProfile"
          component={CustomerProfile}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="StaffList"
          component={StaffList}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="StaffInfo"
          component={StaffInfo}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="ApplianceList"
          component={ApplianceList}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="ProductDetail"
          component={ProductDetail}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="AddProduct"
          component={AddProduct}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="PackageSettings"
          component={PackageSettings}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="TransactionView"
          component={TransactionView}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="ProductTransactionView"
          component={ProductTransactionView}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="TransactionDetails"
          component={TransactionDetails}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="ProductTransactionDetails"
          component={ProductTransactionDetails}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="EditCustomer"
          component={EditCustomer}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="AllTransactions"
          component={AllTransactions}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="SecurityScreen"
          component={SecurityScreen}
          options={{ headerShown: false }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default App;
