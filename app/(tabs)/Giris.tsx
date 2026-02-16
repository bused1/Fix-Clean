import React, { useState, useEffect } from "react";
import { View, Text, TextInput, Button, StyleSheet, Alert, Vibration, ActivityIndicator,ImageBackground,  KeyboardAvoidingView,
ScrollView, Platform } from "react-native";
import { Picker } from '@react-native-picker/picker';
import { useNavigation } from '@react-navigation/native';
import { auth } from '../../firebase'; // Firebase Auth örneğiniz
import { signInWithEmailAndPassword } from "firebase/auth";

export default function Giris({ setIsLoggedIn }) {
  const navigation = useNavigation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [userType, setUserType] = useState('hizmet_alan'); // Kullanıcı tipi
  const [loading, setLoading] = useState(false); // Yükleme durumu
  const [countdown, setCountdown] = useState(3); // Geri sayım

  useEffect(() => {
    let timer;
    if (loading && countdown > 0) {
      timer = setTimeout(() => setCountdown(countdown - 1), 1000);
    } else if (loading && countdown === 0) {
      setLoading(false);
      Vibration.vibrate(1000);
      Alert.alert(
        'Giriş Başarılı',
        `Hoşgeldiniz ${email}\nKullanıcı tipi: ${userType}`,
        [
          {
            text: 'Tamam',
            onPress: () => navigation.navigate('Profil'),
          },
        ],
        { cancelable: false }
      );
    }
    return () => clearTimeout(timer);
  }, [loading, countdown]);

  const handleLogin = async () => {
    if (loading) return; // Eğer zaten loading ise engelle

    if (!email.trim() || !password.trim()) {
      Alert.alert('Hata', 'Lütfen e-posta ve şifreyi giriniz.');
      return;
    }

    try {
      setCountdown(3); // Geri sayımı sıfırla
      setLoading(true); // Loading başlat

      // Firebase giriş işlemi
      await signInWithEmailAndPassword(auth, email, password);

    } catch (error) {
      setLoading(false);
      Alert.alert('Hata', 'E-posta veya şifre hatalı.');
      console.error("Giriş hatası:", error.message);
    }
  };

  return (
       <ImageBackground
                  source={require('../../assets/images/arkaplan2.jpg')}
                  style={styles.background}
                  resizeMode="cover"
                >
          <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : undefined} // Klavye görünümünü iOS için ayarla
            style={{ flex: 1 }}
          >
          <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Giriş Yap</Text>
      <Text style={styles.label}>Kullanıcı Tipi</Text>
      <View style={styles.pickerContainer}>
      <Picker
        selectedValue={userType}
        onValueChange={setUserType}
        style={styles.picker}
      >
        <Picker.Item label="Hizmet Alan" value="hizmet_alan" />
        <Picker.Item label="Hizmet Veren" value="hizmet_veren" />
      </Picker>
      </View>


      <Text style={styles.label}>E-posta</Text>
      <TextInput
        style={styles.input}
        placeholder="E-posta giriniz"
        keyboardType="email-address"
        autoCapitalize="none"
        value={email}
        onChangeText={setEmail}
      />

      <Text style={styles.label}>Şifre</Text>
      <TextInput
        style={styles.input}
        placeholder="Şifre giriniz"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#E9B3B3" />
          <View style={styles.countdownCircle}>
            <Text style={styles.countdownText}>{countdown}</Text>
          </View>
        </View>
      ) : (
        <View style={styles.buttonContainer}>
          <Button title="Giriş Yap" onPress={handleLogin} color="#E9B3B3" />
        </View>
      )}
     </ScrollView>
     </KeyboardAvoidingView>
     </ImageBackground>
  );
}

const styles = StyleSheet.create({
  container: {
      padding: 20,
      paddingBottom: 40,
       backgroundColor: 'rgba(255, 255, 255, 0.8)',
    },
   background: {
        flex: 1,
        justifyContent: 'center',
      },

  title: {
    fontSize: 28,
    marginBottom: 24,
    marginTop:30,
    textAlign: 'center',
    fontWeight: 'bold',
    color: '#333',
  },
  label: {
    fontSize: 16,
    marginTop: 12,
    marginBottom: 6,
    color: '#555',
  },
  input: {
    borderWidth: 1,
    borderColor: '#E9B3B3',
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 16,
    color: '#333',
  },
  picker: {
    borderWidth: 1,
    borderColor: '#E9B3B3',
    borderRadius: 6,
    marginBottom: 12,
  },
  buttonContainer: {
    marginTop: 24,
  },
  loadingContainer: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: [{ translateX: -70 }, { translateY: -25 }],
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.95)',
    padding: 20,
    borderRadius: 10,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
   pickerContainer: {
      borderColor: "#E9B3B3",
      borderRadius: 6,
      marginBottom: 12,
      overflow: "hidden",
    },
  countdownCircle: {
    marginLeft: 20,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#E9B3B3',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.3,
    shadowRadius: 2,
  },
  countdownText: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
  },
});
