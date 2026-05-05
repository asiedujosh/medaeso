/**
 * @format
 */

import { AppRegistry } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import App from './App';
import { name as appName } from './app.json';
import ServiceApiDataProvider from './context/services/service_context_api';
import AuthApiDataProvider from './context/auth/auth_context_api';
import StaffApiDataProvider from './context/staff/staff_context_api';
import InitiateApiDataProvider from './context/initiate/initiate_context_api';
import PackageApiDataProvider from './context/package/package_context_api';
import ProductApiDataProvider from './context/product/product_context_api';

const Root = () => {
  return (
    <SafeAreaProvider>
    <AuthApiDataProvider>
      <StaffApiDataProvider>
        <ProductApiDataProvider>
          <PackageApiDataProvider>
            <InitiateApiDataProvider>
              <ServiceApiDataProvider>
                <App />
              </ServiceApiDataProvider>
            </InitiateApiDataProvider>
          </PackageApiDataProvider>
        </ProductApiDataProvider>
      </StaffApiDataProvider>
    </AuthApiDataProvider>
    </SafeAreaProvider>
  );
};

AppRegistry.registerComponent(appName, () => Root);
