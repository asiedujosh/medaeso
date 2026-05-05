import React, { createContext, useState, useEffect } from 'react';
import { Get_All_Package, Update_Package } from './package';

export const PackageApiData = createContext();

const PackageApiDataProvider = props => {
  const [packageList, setPackageList] = useState([]);

  useEffect(() => {
    ProcessGetPackage();
  }, []);

  const ProcessGetPackage = async () => {
    let response = await Get_All_Package();
    if (response) {
      console.log(response.data.data);
      setPackageList(response.data.data);
    }
  };

  const ProcessUpdatePackage = async (id, data) => {
    let response = await Update_Package(id, data);
    if (response) {
      console.log(response.data);
    }
  };

  return (
    <PackageApiData.Provider value={{ packageList, ProcessUpdatePackage }}>
      {props.children}
    </PackageApiData.Provider>
  );
};

export default PackageApiDataProvider;
