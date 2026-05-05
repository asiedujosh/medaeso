import React, { useState, useContext } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { User, Phone, Lock, Hash, ArrowRight, Eye, EyeOff } from 'lucide-react-native';
import { AuthApiData } from '../context/auth/auth_context_api';

const Home = ({ navigation }) => {
  const { ProcessSignUp, ProcessLogin } = useContext(AuthApiData);
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword]             = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // 1. Initialize the state for all fields
  const [formData, setFormData] = useState({
    user_name: '',
    phone_number: '',
    role_code: '',
    password: '',
    password_confirmation: '',
  });

  // 2. Helper function to update state dynamically
  const handleInputChange = (name, value) => {
    setFormData({ ...formData, [name]: value });
  };

  // 3. Handle Submit and log info
  const handleSubmit = async () => {
    // Basic validation
    if (!isLogin && formData.password !== formData.password_confirmation) {
      Alert.alert('Error', 'Passwords do not match!');
      return;
    }

    setLoading(true); // 3. Start loading

    try {
      if (!isLogin) {
        let data = {
          user_name: formData.user_name,
          phone_number: formData.phone_number,
          role_code: formData.role_code,
          password: formData.password,
          password_confirmation: formData.password_confirmation,
        };

        let response = await ProcessSignUp(data);

        if (!response) {
          Alert.alert('Error', 'Authentication failed. Please try again.');
        }
      } else {
        let data = {
          phone_number: formData.phone_number,
          password: formData.password,
        };

        let response = await ProcessLogin(data);
        if (!response) {
          Alert.alert('Error', 'Login failed. Please try again.');
        }
      }
    } catch (error) {
      Alert.alert('Error', 'An unexpected error occurred.');
      console.error(error);
    } finally {
      setLoading(false); // 4. Stop loading regardless of outcome
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {/* Header Section */}
          <View style={styles.header}>
            <Text style={styles.welcomeText}>Welcome to</Text>
            <Text style={styles.brandText}>Medaeso</Text>
            <Text style={styles.subtitle}>
              Secure your future, one step at a time.
            </Text>
          </View>

          {/* Toggle Tabs */}
          {/* Toggle Tabs */}
          <View style={styles.tabContainer}>
            <TouchableOpacity
              onPress={() => { setIsLogin(true); setShowPassword(false); setShowConfirmPassword(false); }}
              style={[styles.tab, isLogin && styles.activeTab]}
              disabled={loading}
            >
              <Text style={[styles.tabText, isLogin && styles.activeTabText]}>
                Login
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => { setIsLogin(false); setShowPassword(false); setShowConfirmPassword(false); }}
              style={[styles.tab, !isLogin && styles.activeTab]}
              disabled={loading}
            >
              <Text style={[styles.tabText, !isLogin && styles.activeTabText]}>
                Sign Up
              </Text>
            </TouchableOpacity>
          </View>

          {/* Form Fields */}
          <View style={styles.form}>
            {!isLogin && (
              <View style={styles.inputWrapper}>
                <User color="#666" size={20} style={styles.icon} />
                <TextInput
                  placeholder="Username"
                  style={styles.input}
                  placeholderTextColor="#999"
                  value={formData.user_name}
                  onChangeText={val => handleInputChange('user_name', val)}
                  editable={!loading}
                />
              </View>
            )}

            <View style={styles.inputWrapper}>
              <Phone color="#666" size={20} style={styles.icon} />
              <TextInput
                placeholder="Phone Number"
                style={styles.input}
                keyboardType="phone-pad"
                placeholderTextColor="#999"
                value={formData.phone_number}
                onChangeText={val => handleInputChange('phone_number', val)}
                editable={!loading}
              />
            </View>

            {!isLogin && (
              <View style={styles.inputWrapper}>
                <Hash color="#666" size={20} style={styles.icon} />
                <TextInput
                  placeholder="Invite Code (Optional)"
                  style={styles.input}
                  placeholderTextColor="#999"
                  value={formData.role_code}
                  onChangeText={val => handleInputChange('role_code', val)}
                  editable={!loading}
                />
              </View>
            )}

            <View style={styles.inputWrapper}>
              <Lock color="#666" size={20} style={styles.icon} />
              <TextInput
                placeholder="Password"
                style={styles.input}
                secureTextEntry={!showPassword}
                placeholderTextColor="#999"
                value={formData.password}
                onChangeText={val => handleInputChange('password', val)}
                editable={!loading}
              />
              <TouchableOpacity
                style={styles.eyeBtn}
                onPress={() => setShowPassword(v => !v)}
                disabled={loading}
              >
                {showPassword
                  ? <EyeOff size={20} color="#94a3b8" />
                  : <Eye    size={20} color="#94a3b8" />}
              </TouchableOpacity>
            </View>

            {!isLogin && (
              <View style={styles.inputWrapper}>
                <Lock color="#666" size={20} style={styles.icon} />
                <TextInput
                  placeholder="Confirm Password"
                  style={styles.input}
                  secureTextEntry={!showConfirmPassword}
                  placeholderTextColor="#999"
                  value={formData.password_confirmation}
                  onChangeText={val =>
                    handleInputChange('password_confirmation', val)
                  }
                  editable={!loading}
                />
                <TouchableOpacity
                  style={styles.eyeBtn}
                  onPress={() => setShowConfirmPassword(v => !v)}
                  disabled={loading}
                >
                  {showConfirmPassword
                    ? <EyeOff size={20} color="#94a3b8" />
                    : <Eye    size={20} color="#94a3b8" />}
                </TouchableOpacity>
              </View>
            )}

            {isLogin && (
              <TouchableOpacity style={styles.forgotPass}>
                <Text style={styles.forgotText}>Forgot Password?</Text>
              </TouchableOpacity>
            )}

            {/* Submit Button */}
            <TouchableOpacity
              style={[styles.submitBtn, loading && styles.disabledBtn]}
              onPress={handleSubmit}
              disabled={loading} // 6. Disable button
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" /> // 7. Show spinner
              ) : (
                <>
                  <Text style={styles.submitBtnText}>
                    {isLogin ? 'Login' : 'Create Account'}
                  </Text>
                  <ArrowRight color="#fff" size={20} />
                </>
              )}
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  scrollContent: {
    padding: 24,
    flexGrow: 1,
    justifyContent: 'center',
  },
  header: {
    marginBottom: 40,
  },
  welcomeText: {
    fontSize: 18,
    color: '#64748b',
    fontWeight: '500',
  },
  brandText: {
    fontSize: 42,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -1,
  },
  subtitle: {
    fontSize: 14,
    color: '#94a3b8',
    marginTop: 8,
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#E2E8F0',
    borderRadius: 12,
    padding: 4,
    marginBottom: 30,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 8,
  },
  activeTab: {
    backgroundColor: '#FFFFFF',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  tabText: {
    fontWeight: '600',
    color: '#64748b',
  },
  activeTabText: {
    color: '#0F172A',
  },
  form: {
    gap: 16,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    height: 60,
  },
  icon: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: '#0F172A',
  },
  eyeBtn: {
    padding: 4,
    marginLeft: 8,
  },
  forgotPass: {
    alignSelf: 'flex-end',
  },
  forgotText: {
    color: '#3B82F6',
    fontWeight: '600',
  },
  submitBtn: {
    backgroundColor: '#0F172A',
    flexDirection: 'row',
    height: 60,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
    gap: 8,
  },
  disabledBtn: {
    backgroundColor: '#64748b', // Fade the button when disabled
  },
  submitBtnText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },
});

export default Home;
