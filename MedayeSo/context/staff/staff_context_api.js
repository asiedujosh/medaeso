import React, { createContext, useState, useEffect } from 'react';
import { Get_All_Staff } from './staff';

export const StaffApiData = createContext();

const StaffApiDataProvider = props => {
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(false);

  const ProcessGetAllStaff = async () => {
    setLoading(true);

    try {
      let response = await Get_All_Staff();

      if (response && response.success && response.data) {
        console.log('Staff Data fetched:', response.data);

        // Map the data to match your new Controller structure
        const formattedStaff = response.data.map(user => ({
          id: user.id,
          user_name: user.user_name,
          phone_number: user.phone_number,
          role: user.role,
          status: user.status,
          created_at: user.created_at,
          total_clients: user.total_clients,
          // We also map the nested clients array inside each staff member
          clients: user.clients.map(client => ({
            id: client.id,
            client_name: client.client_name,
            phone: client.phone,
            network: client.network,
            status: client.status,
            date: client.date,
          })),
        }));

        // Set the state once with the new nested structure
        setStaff(formattedStaff);
      } else {
        setStaff([]);
        console.log('No staff records found or response failed');
      }
    } catch (error) {
      console.error('An error occurred fetching all staff:', error);
      setStaff([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <StaffApiData.Provider value={{ ProcessGetAllStaff, staff, loading }}>
      {props.children}
    </StaffApiData.Provider>
  );
};

export default StaffApiDataProvider;
