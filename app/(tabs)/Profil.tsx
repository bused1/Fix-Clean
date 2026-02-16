import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Image, TouchableOpacity, Alert } from 'react-native';
import { doc, getDoc, onSnapshot, setDoc } from 'firebase/firestore';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { useNavigation } from '@react-navigation/native';
import { db } from '../../firebase';
import { auth } from '../../firebase';
import { storage } from '../../firebase';
import * as ImagePicker from 'expo-image-picker';

export default function UserProfileScreen() {
    const navigation = useNavigation();
  const [currentUserData, setCurrentUserData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [loggedInUser, setLoggedInUser] = useState(null);
  const [profileImage, setProfileImage] = useState(null);
  const [imageUploadLoading, setImageUploadLoading] = useState(false);



  const formatBirthDate = (dateString) => {
    if (!dateString) return 'Belirtilmemiş';
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) {
        return 'Geçersiz Tarih';
      }
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      return `${year}/${month}/${day}`;
    } catch (e) {
      console.error("Doğum tarihi formatlama hatası:", e);
      return 'Formatlama Hatası';
    }
  };

  useEffect(() => {
    if (!db || !auth || !storage) {
      console.error('Firestore, Auth veya Storage örneği (db/auth/storage) doğru şekilde başlatılmadı veya import edilmedi! Lütfen `../../firebase.js` dosyasını kontrol edin.');
      setError('Veritabanı/Kimlik doğrulama/Depolama bağlantısı bulunamadı. Lütfen Firebase yapılandırmanızı kontrol edin.');
      setLoading(false);
      return;
    }

    let activeFirestoreUnsubscribe = () => {};

    const setupUserListeners = async (user) => {
      setLoading(true);
      setError(null);
      setCurrentUserData(null);

      if (activeFirestoreUnsubscribe) {
        activeFirestoreUnsubscribe();
      }

      try {
        const temizlikciDocRef = doc(db, 'temizlikciler', user.uid);
        const kullaniciDocRef = doc(db, 'kullanicilar', user.uid);

        const temizlikciDocSnap = await getDoc(temizlikciDocRef);

        if (temizlikciDocSnap.exists()) {
          activeFirestoreUnsubscribe = onSnapshot(
            temizlikciDocRef,
            (docSnapshot) => {
              if (docSnapshot.exists()) {
                const data = docSnapshot.data();
                console.log("Firestore (Temizlikçiler) Kullanıcı Verisi:", data);
                setCurrentUserData({
                  id: docSnapshot.id,
                  ad: data.ad || 'Belirtilmemiş',
                  email: user.email || 'Yok',
                  userType: data.userType || 'Temizlikçi',
                  dateOfBirth: formatBirthDate(data.dateOfBirth),
                  profileImageUrl: data.profileImageUrl || null,
                  address: data.address || 'Belirtilmemiş',
                  phone: data.phone || 'Belirtilmemiş',
                });
                setProfileImage(data.profileImageUrl);
                setLoading(false);
              } else {
                setError('Temizlikçi bilgileriniz veritabanında bulunamadı veya silindi.');
                setCurrentUserData(null);
                setLoading(false);
              }
            },
            (err) => {
              console.error("Temizlikçi verisi çekilirken hata oluştu:", err);
              setError('Temizlikçi bilgileriniz yüklenirken bir sorun oluştu. Lütfen daha sonra tekrar deneyin.');
              setCurrentUserData(null);
              setLoading(false);
            }
          );
        } else {
          const kullaniciDocSnap = await getDoc(kullaniciDocRef);

          if (kullaniciDocSnap.exists()) {
            activeFirestoreUnsubscribe = onSnapshot(
              kullaniciDocRef,
              (docSnapshot) => {
                if (docSnapshot.exists()) {
                  const data = docSnapshot.data();
                  console.log("Firestore (Kullanıcılar) Kullanıcı Verisi:", data);
                  setCurrentUserData({
                    id: docSnapshot.id,
                    ad: data.ad || 'Belirtilmemiş',
                    email: user.email || 'Yok',
                    userType: data.userType || 'Kullanıcı',
                    dateOfBirth: formatBirthDate(data.dateOfBirth),
                    profileImageUrl: data.profileImageUrl || null,
                    address: data.address || 'Belirtilmemiş',
                  });
                  setProfileImage(data.profileImageUrl);
                  setLoading(false);
                } else {
                  setError('Kullanıcı bilgileriniz veritabanında bulunamadı veya silindi.');
                  setCurrentUserData(null);
                  setLoading(false);
                }
              },
              (err) => {
                console.error("Kullanıcı verisi çekilirken hata oluştu:", err);
                setError('Kullanıcı bilgileriniz yüklenirken bir sorun oluştu. Lütfen daha sonra tekrar deneyin.');
                setCurrentUserData(null);
                setLoading(false);
              }
            );
          } else {
            console.warn("Kullanıcıya ait belge bulunamadı: Ne temizlikçiler ne de kullanıcılar koleksiyonunda.", user.uid);
            setError('Kullanıcı bilgileriniz veritabanında bulunamadı. Lütfen kaydolduğunuzdan veya doğru bir hesapla giriş yaptığınızdan emin olun.');
            setCurrentUserData(null);
            setLoading(false);
          }
        }
      } catch (err) {
        console.error("Koleksiyonlardan veri çekilirken genel bir hata oluştu:", err);
        setError('Bilgileriniz yüklenirken beklenmedik bir sorun oluştu. Lütfen daha sonra tekrar deneyin.');
        setCurrentUserData(null);
        setLoading(false);
      }
    };

    const authUnsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        setLoggedInUser(user);
        setupUserListeners(user);
      } else {
        console.log("Kullanıcı giriş yapmadı.");
        if (activeFirestoreUnsubscribe) {
          activeFirestoreUnsubscribe();
        }
        setLoggedInUser(null);
        setCurrentUserData(null);
        setError('Lütfen giriş yapınız.');
        setLoading(false);
      }
    });

    return () => {
      authUnsubscribe();
      if (activeFirestoreUnsubscribe) {
        activeFirestoreUnsubscribe();
      }
    };
  }, [db, auth, storage]);

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert(
        'İzin Reddedildi',
        'Profil fotoğrafı yüklemek için galeri iznine ihtiyacımız var. Lütfen uygulama ayarlarından medya iznini etkinleştirin.'
      );
      return;
    }

    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled) {
      const selectedUri = result.assets[0].uri;
      setProfileImage(selectedUri);
      uploadImage(selectedUri);
    } else {
      console.log('Kullanıcı fotoğraf seçimini iptal etti.');
    }
  };

  const uploadImage = async (uri) => {
    if (!loggedInUser || !currentUserData) {
      Alert.alert('Hata', 'Giriş yapmadığınız veya profil verileriniz yüklenmediği için fotoğraf yükleyemezsiniz.');
      setImageUploadLoading(false);
      return;
    }

    setImageUploadLoading(true);

    try {
      const response = await fetch(uri);
      const blob = await response.blob();

      const imageRef = ref(storage, `profile_images/${loggedInUser.uid}`);

      const snapshot = await uploadBytes(imageRef, blob);
      const downloadURL = await getDownloadURL(snapshot.ref);

      let userDocRef;
      if (currentUserData.userType === 'Temizlikçi') {
        userDocRef = doc(db, 'temizlikciler', loggedInUser.uid);
      } else {
        userDocRef = doc(db, 'kullanicilar', loggedInUser.uid);
      }

      await setDoc(userDocRef, { profileImageUrl: downloadURL }, { merge: true });

      setProfileImage(downloadURL);
      Alert.alert('Başarılı', 'Profil fotoğrafı başarıyla yüklendi!');

    } catch (error) {
      console.error("Fotoğraf yükleme veya Firestore güncelleme hatası:", error);
      Alert.alert('Hata', 'Fotoğraf yüklenirken bir sorun oluştu: ' + error.message);
    } finally {
      setImageUploadLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      Alert.alert('Çıkış Yapıldı', 'Başarıyla çıkış yaptınız.');
    } catch (error) {
      console.error("Çıkış yaparken hata oluştu:", error);
      Alert.alert('Hata', 'Çıkış yapılırken bir sorun oluştu: ' + error.message);
    }
  };

  const handleGoToLogin = () => {
    navigation.navigate('Giris');
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#E9B3B3" />
        <Text style={styles.loadingText}>Bilgileriniz yükleniyor...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>{error}</Text>
        {/* Giriş Sayfasına Yönlendirme Butonu */}
        {error === 'Lütfen giriş yapınız.' && (
          <TouchableOpacity onPress={handleGoToLogin} style={styles.loginButton}>
            <Text style={styles.loginButtonText}>Giriş Yap</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.scrollViewContent}>
      <View style={styles.container}>
        <Text style={styles.title}>Hesap Bilgileriniz</Text>

        <View style={styles.imagePickerContainer}>
          <TouchableOpacity onPress={pickImage} style={styles.imagePickerButton} disabled={imageUploadLoading}>
            {profileImage ? (
              <Image source={{ uri: profileImage }} style={styles.profileImage} />
            ) : (
              <View style={styles.profileImagePlaceholder}>
                <Text style={styles.profileImagePlaceholderText}>Fotoğraf Seç</Text>
              </View>
            )}
          </TouchableOpacity>
          {imageUploadLoading ? (
            <ActivityIndicator size="small" color="#E9B3B3" style={styles.uploadIndicator} />
          ) : (
            <Text style={styles.uploadText}>Profil Fotoğrafı Ekle/Güncelle</Text>
          )}
        </View>

        {currentUserData ? (
          <View style={styles.userItem}>
            <Text style={styles.userInfoText}>
              <Text style={styles.boldText}>Ad:</Text> {currentUserData.ad}
            </Text>
            <Text style={styles.userInfoText}>
              <Text style={styles.boldText}>E-posta:</Text> {currentUserData.email}
            </Text>
            <Text style={styles.userInfoText}>
              <Text style={styles.boldText}>Kullanıcı Tipi:</Text> {currentUserData.userType}
            </Text>
            <Text style={styles.userInfoText}>
              <Text style={styles.boldText}>Doğum Tarihi:</Text> {currentUserData.dateOfBirth}
            </Text>
            {currentUserData.userType === 'Temizlikçi' && (
              <>
                <Text style={styles.userInfoText}>
                  <Text style={styles.boldText}>Adres:</Text> {currentUserData.address}
                </Text>
                <Text style={styles.userInfoText}>
                  <Text style={styles.boldText}>Telefon:</Text> {currentUserData.phone}
                </Text>
              </>
            )}
            {currentUserData.userType === 'Kullanıcı' && (
              <>
                <Text style={styles.userInfoText}>
                  <Text style={styles.boldText}>Ad:</Text> {currentUserData.ad}
                </Text>
              </>
            )}
          </View>
        ) : (
          <Text style={styles.noUsersText}>
            Görüntülenecek kullanıcı bilgisi bulunamadı. Lütfen giriş yaptığınızdan emin olun.
          </Text>
        )}

        <TouchableOpacity onPress={handleLogout} style={styles.logoutButton}>
          <Text style={styles.logoutButtonText}>Çıkış Yap</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollViewContent: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  container: {
    padding: 20,
    backgroundColor: '#f5f5f5',
    flex: 1,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
  },
  title: {
    fontSize: 26,
    marginTop:40,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
    color: '#333',
  },
  userItem: {
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 10,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  userInfoText: {
    fontSize: 16,
    color: '#555',
    marginBottom: 4,
  },
  boldText: {
    fontWeight: 'bold',
    color: '#333',
  },
  noUsersText: {
    fontSize: 18,
    textAlign: 'center',
    marginTop: 50,
    color: '#888',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#555',
  },
  errorText: {
    fontSize: 18,
    color: '#444',
    textAlign: 'center',
  },
  imagePickerContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  profileImage: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#e0e0e0',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#ccc',
  },
  profileImagePlaceholder: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#e0e0e0',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#ccc',
  },
  profileImagePlaceholderText: {
    color: '#888',
    fontSize: 14,
  },
  imagePickerButton: {
    marginBottom: 10,
  },
  uploadText: {
    fontSize: 14,
    color: '#555',
  },
  uploadIndicator: {
    marginTop: 5,
  },
  logoutButton: {
    backgroundColor: '#E9B3B3',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 4,
  },
  logoutButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  loginButton: {
    backgroundColor: '#E9B3B3',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 4,
  },
  loginButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
});
