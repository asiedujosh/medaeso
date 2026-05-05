import React, { useContext } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Bell, LogOut, ShieldAlert } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import { AuthApiData } from '../context/auth/auth_context_api';

const Header = () => {
  const { processLogOut, isAdmin } = useContext(AuthApiData);
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: async () => {
          await processLogOut();
        },
      },
    ]);
  };

  return (
    // paddingTop: insets.top pushes the navbar below the status bar, notch,
    // and Dynamic Island on every device. When the header is inside a screen's
    // own SafeAreaView, insets.top is already consumed there and returns 0,
    // so no double-padding occurs.
    <View style={[styles.safeArea, { paddingTop: insets.top }]}>
      <View style={styles.container}>
        <View>
          <Text style={styles.brandText}>Medaeso</Text>
        </View>

        <View style={styles.rightContainer}>
          <TouchableOpacity style={styles.iconButton}>
            <Bell size={24} color="#E0F2FE" />
            <View style={styles.dot} />
          </TouchableOpacity>

          {/* Security icon — System Admin only */}
          {isAdmin && (
            <TouchableOpacity
              style={styles.iconButton}
              onPress={() => navigation.navigate('SecurityScreen')}
            >
              <ShieldAlert size={24} color="#fbbf24" />
            </TouchableOpacity>
          )}

          <TouchableOpacity style={styles.iconButton} onPress={handleLogout}>
            <LogOut size={24} color="#E0F2FE" />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: '#0369a1',
  },
  container: {
    height: 60,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    backgroundColor: '#0369a1',
  },
  brandText: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  rightContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconButton: {
    marginLeft: 18,
    position: 'relative',
    padding: 4,
  },
  dot: {
    position: 'absolute',
    top: 2,
    right: 2,
    width: 10,
    height: 10,
    backgroundColor: '#F87171',
    borderRadius: 5,
    borderWidth: 2,
    borderColor: '#0369a1',
  },
});

export default Header;
