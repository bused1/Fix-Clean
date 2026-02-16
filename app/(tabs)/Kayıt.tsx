import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  Button,
  StyleSheet,
  Alert,
  ActivityIndicator,
  Vibration,
  Platform,
  ScrollView,
  ImageBackground,
  KeyboardAvoidingView,
} from "react-native";
import { Picker } from "@react-native-picker/picker";
import DateTimePicker from "@react-native-community/datetimepicker";
import * as Location from 'expo-location'; // Konum servisini import edin
import { auth, db } from '../../firebase'; // Firebase Auth ve Firestore db örnekleri
import { createUserWithEmailAndPassword } from "firebase/auth"; // E-posta/şifre ile kullanıcı oluşturma
import { doc, setDoc } from "firebase/firestore"; // Firestore'a belge eklemek için

export default function Kayıt() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [userType, setUserType] = useState("hizmet_alan"); // Varsayılan kullanıcı tipi
  const [telefon, setTelefon] = useState(""); // Telefon numarası için yeni state
  const [ad, setAd] = useState(""); // Ad için yeni state

  // Hizmet kategorisi seçenekleri (sabittir)
  const serviceCategories = ['Temizlik', 'Nakliye', 'Dekorasyon', 'Oto Tamir', 'Tamir', 'Boyacı'];

  // Kategori için yeni state, başlangıçta boş string olarak ayarlandı
  const [kategori, setKategori] = useState("");

  const [currentLocation, setCurrentLocation] = useState(null); // Konum verisi için yeni state
  const [gettingLocation, setGettingLocation] = useState(false); // Konum alma yükleme durumu

  const [loading, setLoading] = useState(false); // Yükleme durumu
  const [date, setDate] = useState(new Date()); // Doğum tarihi için state
  const [showDatePicker, setShowDatePicker] = useState(false); // Tarih seçici görünürlüğü
  const [countdown, setCountdown] = useState(0);


  useEffect(() => {
    console.log('useEffect triggered for userType:', userType);
    if (userType === "hizmet_veren") {
      if (!kategori || !serviceCategories.includes(kategori)) {
        if (serviceCategories.length > 0) {
          console.log('Setting default category to:', serviceCategories[0]);
          setKategori(serviceCategories[0]); // Varsayılan olarak ilk kategoriyi seç
        } else {
          console.log('Service categories are empty, setting category to empty string.');
          setKategori(""); // Kategori seçenekleri yoksa boş bırak (beklenmeyen durum)
        }
      }
    } else {
      // Eğer kullanıcı tipi hizmet veren değilse, kategoriyi sıfırla
      console.log('User type is not hizmet_veren, clearing category.');
      setKategori("");
    }
  }, [userType, kategori]); // Kategori bağımlılığı da eklendi, böylece kategori manuel olarak değişirse de kontrol edilsin


  // Tarih seçici değiştiğinde çağrılan fonksiyon
  const onChangeDate = (event, selectedDate) => {
    console.log('onChangeDate triggered. Event:', event, 'Selected Date:', selectedDate); // Hata ayıklama için alınan event ve selectedDate değerlerini loglayın

    setShowDatePicker(Platform.OS === "ios"); // iOS'ta otomatik kapanır
    if (selectedDate) {
      setDate(selectedDate); // Seçilen tarihi kaydet
    } else {
      console.log("DateTimePicker: Date selection cancelled or dismissed."); // Kullanıcı tarih seçiciyi iptal etmiş olabilir
    }
  };

  // Kullanıcının mevcut konumunu alma fonksiyonu
  const getLocation = async () => {
    setGettingLocation(true);
    let { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Konum İzni', 'Uygulamanın konumunuza erişmesine izin vermelisiniz.');
      setGettingLocation(false);
      return;
    }

    try {
      let location = await Location.getCurrentPositionAsync({});
      setCurrentLocation({
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      });
      Alert.alert('Konum Alındı', 'Konumunuz başarıyla alındı.');
    } catch (error) {
      console.error("Konum alınamadı:", error);
      Alert.alert('Konum Hatası', 'Konumunuz alınırken bir hata oluştu. Lütfen tekrar deneyin.');
      setCurrentLocation(null);
    } finally {
      setGettingLocation(false);
    }
  };
  useEffect(() => {
     let timer;
     if (loading && countdown > 0) {
       timer = setTimeout(() => setCountdown(countdown - 1), 1000);
     }
     return () => clearTimeout(timer);
   }, [loading, countdown]);



  // Kayıt işlemini yöneten fonksiyon
  const handleRegister = async () => {
    if (!email.trim() || !password.trim() || !telefon.trim() || !ad.trim()) {
      Alert.alert("Hata", "Lütfen tüm alanları doldurunuz.");
      return;
    }

    if (userType === "hizmet_veren") {
        if (!kategori.trim()) {
            Alert.alert("Hata", "Lütfen hizmet kategorisi seçiniz.");
            return;
        }
        if (!currentLocation) {
            Alert.alert("Hata", "Hizmet veren olarak kayıt olmak için konumunuzu almalısınız.");
            return;
        }
    }

    if (password !== confirmPassword) {
      Alert.alert("Hata", "Şifreler eşleşmiyor.");
      Vibration.vibrate(500); // Kısa titreşim
      return;
    }
     setCountdown(3);
    setLoading(true); // Yüklemeyi başlat

    try {
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        email,
        password
      );
      const user = userCredential.user;

      const userDataToSave = {
        email,
        userType,
        telefon, // Telefon numarasını kaydet
        ad, // Ad bilgisini kaydet
        dateOfBirth: date.toISOString(), // Tarihi ISO string formatında kaydet
        createdAt: new Date().toISOString(), // Kayıt tarihini ekle
      };

      if (currentLocation) {
        userDataToSave["coordinate.latitude"] = currentLocation.latitude;
        userDataToSave["coordinate.longitude"] = currentLocation.longitude;
      }

      // Kullanıcı tipine göre farklı koleksiyonlara kaydet
      if (userType === "hizmet_veren") {
        await setDoc(doc(db, "temizlikciler", user.uid), {
          ...userDataToSave,
          kategori,
        });
        console.log("Hizmet veren temizlikciler koleksiyonuna kaydedildi:", user.uid);
      } else if (userType === "hizmet_alan") {
        await setDoc(doc(db, "kullanicilar", user.uid), {
          ...userDataToSave,
          // Hizmet alanlara özel ek alanlar buraya eklenebilir
        });
        console.log("Hizmet alan kullanicilar koleksiyonuna kaydedildi:", user.uid);
      } else {
        console.warn("Bilinmeyen kullanıcı tipi:", userType);
        // Varsayılan olarak kullanicilar koleksiyonuna kaydedilebilir veya bir hata verilebilir
        await setDoc(doc(db, "kullanicilar", user.uid), {
          ...userDataToSave,
        });
        console.log("Bilinmeyen kullanıcı tipi varsayılan olarak kullanicilar koleksiyonuna kaydedildi:", user.uid);
      }
  setCountdown(3);
  setLoading(true);

      Alert.alert("Kayıt Başarılı", "Giriş yapabilirsiniz.");
      Vibration.vibrate(1000); // Başarılı girişte titreşim
            setCountdown(5);

      // Başarılı kayıttan sonra kullanıcıyı yönlendirebilirsiniz (örneğin: navigation.navigate('Giris'))
    } catch (error) {
      console.error("Kayıt hatası:", error); // Konsola hata yazdır
      Alert.alert("Kayıt Hatası", error.message); // Kullanıcıya hata mesajı göster
    } finally {
      setLoading(false); // Yüklemeyi durdur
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
        <Text style={styles.title}>Kayıt Ol</Text>
        <Text style={styles.label}>Kullanıcı Tipi</Text>
        <View style={styles.pickerContainer}>
          <Picker
            selectedValue={userType}
            onValueChange={(itemValue) => {
              console.log('Picker (userType) - New value:', itemValue, 'Current userType:', userType);
              setUserType(itemValue);
            }}
          >
            <Picker.Item label="Hizmet Alan" value="hizmet_alan" />
            <Picker.Item label="Hizmet Veren" value="hizmet_veren" />
          </Picker>
        </View>

        {/* Hizmet Veren ise Kategori Seçiciyi Göster */}
        {userType === "hizmet_veren" && (
          <>
            <Text style={styles.label}>Hizmet Kategorisi</Text>
            <View style={styles.pickerContainer}>
              <Picker
                selectedValue={kategori} // Kategori state'ini kullan
                onValueChange={(itemValue) => {
                  console.log('Picker (kategori) - New value:', itemValue, 'Current kategori:', kategori); // Değişimi logla
                  setKategori(itemValue);
                }}
              >
                <Picker.Item label="Kategori Seçiniz" value="" />
                {serviceCategories.map((cat) => (
                  <Picker.Item key={cat} label={cat} value={cat} />
                ))}
              </Picker>
            </View>
          </>
        )}

        {/* Konum Alanağı */}
        <Text style={styles.label}>Konumunuz</Text>
        <View style={styles.locationContainer}>
          {gettingLocation ? (
            <ActivityIndicator size="small" color="#E9B3B3" />
          ) : (
            <Button
              title={currentLocation ? "Konum Alındı (Değiştir)" : "Konumumu Al"}
              onPress={getLocation}
              color={currentLocation ? "#28a745" : "#E9B3B3"} // Konum alındıysa yeşil buton
            />
          )}
          {currentLocation && (
            <Text style={styles.locationText}>
              Enlem: {currentLocation.latitude.toFixed(4)}, Boylam: {currentLocation.longitude.toFixed(4)}
            </Text>
          )}
        </View>

        {/* Doğum Tarihi Seçici */}
        <Text style={styles.label}>Doğum Tarihi</Text>
        <Button
          title={date.toLocaleDateString()} // Seçilen tarihi göster
          onPress={() => {
            console.log('Show DatePicker button pressed. Current date:', date); // Buton basımını logla
            setShowDatePicker(true);
          }}
          color="#E9B3B3"
        />
        {showDatePicker && (
          <DateTimePicker
            value={date} // Bu değerin undefined olmadığından emin olun
            mode="date"
            display="default"
            onChange={onChangeDate}
            maximumDate={new Date()} // Gelecek bir tarihi seçmeyi engelle
          />
        )}

        {/* E-posta Giriş Alanı */}
        <Text style={styles.label}>E-posta</Text>
        <TextInput
          style={styles.input}
          placeholder="E-posta giriniz"
          keyboardType="email-address"
          autoCapitalize="none"
          value={email} // Bu değerin undefined olmadığından emin olun
          onChangeText={setEmail}
        />

        {/* Telefon Numarası Giriş Alanı */}
        <Text style={styles.label}>Telefon Numarası</Text>
        <TextInput
          style={styles.input}
          placeholder="Telefon numarası giriniz"
          keyboardType="phone-pad" // Telefon numarası girişi için klavye tipi
          value={telefon} // Bu değerin undefined olmadığından emin olun
          onChangeText={setTelefon}
        />

        {/* Ad Giriş Alanı (Yeni Eklendi) */}
        <Text style={styles.label}>Adınız</Text>
        <TextInput
          style={styles.input}
          placeholder="Adınızı giriniz"
          autoCapitalize="words" // Her kelimenin ilk harfini büyük yap
          value={ad} // Ad state'ini kullan
          onChangeText={setAd}
        />

        {/* Şifre Giriş Alanı */}
        <Text style={styles.label}>Şifre</Text>
        <TextInput
          style={styles.input}
          placeholder="Şifre giriniz"
          secureTextEntry
          value={password} // Bu değerin undefined olmadığından emin olun
          onChangeText={setPassword}
        />

        {/* Şifre Tekrar Giriş Alanı */}
        <Text style={styles.label}>Şifre Tekrar</Text>
        <TextInput
          style={styles.input}
          placeholder="Şifrenizi tekrar girin"
          secureTextEntry
          value={confirmPassword} // Bu değerin undefined olmadığından emin olun
          onChangeText={setConfirmPassword}
        />

        {/* Yükleme Göstergesi veya Kayıt Butonu */}
        {loading ? (
          <ActivityIndicator
            size="large"
            color="#E9B3B3"
            style={{ marginTop: 24 }}
          />
        ) : (
          <View style={styles.buttonContainer}>
            <Button title="Kayıt Ol" onPress={handleRegister} color="#E9B3B3" />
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
    textAlign: "center",
    fontWeight: "bold",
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
    borderColor: "#E9B3B3",
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 16,
    color: '#333',
  },
  pickerContainer: {
    borderWidth: 1,
    borderColor: "#E9B3B3",
    borderRadius: 6,
    marginBottom: 12,
    overflow: "hidden", // Picker kenarlığını düzgün gösterir
  },
  buttonContainer: {
    marginTop: 24,
  },
  locationContainer: { // Konum butonu ve metni için stil
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    marginBottom: 12,
    justifyContent: 'space-between',
    flexWrap: 'wrap', // Metin sığmazsa alta geçsin
  },
  locationText: { // Konum metni için stil
    fontSize: 14,
    color: '#666',
    marginLeft: 10,
    flexShrink: 1, // Uzun metinlerde küçülmeye izin ver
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
