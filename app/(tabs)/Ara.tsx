import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions, ScrollView, Animated, Easing } from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import * as Location from 'expo-location';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../../firebase';

const categories = ['Hepsi', 'Temizlik', 'Tamir', 'Nakliye', 'Boyacı', 'Dekorasyon', 'Oto Tamir'];

const MapScreen = () => {
  const [markers, setMarkers] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('Hepsi');
  const [userLocation, setUserLocation] = useState(null);
  const [mapRegion, setMapRegion] = useState(null);
  const [loading, setLoading] = useState(true);

  const mapRef = useRef(null);
  const progress = useRef(new Animated.Value(0)).current;

const animateProgress = () => {
  progress.setValue(0);
  setTimeout(() => {
    Animated.timing(progress, {
      toValue: 1,
      duration: 5000,
      easing: Easing.linear,
      useNativeDriver: false,
    }).start(() => {
      animateProgress();
    });
  }, 500); // 0.5 saniye bekle
};

  useEffect(() => {
    animateProgress();
  }, []);

  const widthInterpolated = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  useEffect(() => {
    (async () => {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        console.log('Konum izni verilmedi!');
        setLoading(false);
        return;
      }

      let location = await Location.getCurrentPositionAsync({});
      setUserLocation({
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      });

      setMapRegion({
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        latitudeDelta: 0.05,
        longitudeDelta: 0.05,
      });
    })();
  }, []);

  useEffect(() => {
    const colRef = collection(db, 'temizlikciler');

    const unsubscribe = onSnapshot(colRef, (querySnapshot) => {
      const data = [];
      querySnapshot.forEach((doc) => {
        const docData = doc.data();
        const lat = docData["coordinate.latitude"];
        const lon = docData["coordinate.longitude"];

        if (typeof lat === 'number' && typeof lon === 'number' && !isNaN(lat) && !isNaN(lon)) {
          data.push({
            id: doc.id,
            ad: (docData.ad || 'İsim yok').trim(),
            kategori: (docData.kategori || 'Bilinmiyor').trim(),
            telefon: (docData.telefon || 'Numara yok').trim(),
            coordinate: {
              latitude: lat,
              longitude: lon,
            },
          });
        }
      });

      setMarkers(data);
      setLoading(false);

      if (mapRef.current && data.length > 0) {
        const coordinatesToFit = data.map(m => m.coordinate);
        if (userLocation) {
          coordinatesToFit.push(userLocation);
        }
        mapRef.current.fitToCoordinates(coordinatesToFit, {
          edgePadding: { top: 50, right: 50, bottom: 50, left: 50 },
          animated: true,
        });
      } else if (!userLocation && data.length > 0) {
        setMapRegion({
          latitude: data[0].coordinate.latitude,
          longitude: data[0].coordinate.longitude,
          latitudeDelta: 0.05,
          longitudeDelta: 0.05,
        });
      }
    });

    return () => unsubscribe();
  }, [userLocation]);

  const filteredData =
    selectedCategory === 'Hepsi'
      ? markers
      : markers.filter(marker => marker.kategori.toLowerCase() === selectedCategory.toLowerCase());

  return (
    <View style={styles.container}>
     {loading && (
       <View style={styles.loadingContainer}>
         <Text style={styles.loadingText}>Yükleniyor...</Text>
         <View style={styles.progressBar}>
           <Animated.View style={[styles.progressBarFill, { width: widthInterpolated }]} />
         </View>
       </View>
     )}

      {(mapRegion || mapRef.current) && !loading && (
        <MapView
          ref={mapRef}
          provider={PROVIDER_GOOGLE}
          style={styles.map}
          showsUserLocation={true}
          initialRegion={mapRegion}
        >
          {filteredData.map(marker => (
            <Marker
              key={marker.id}
              coordinate={marker.coordinate}
              title={marker.ad}
              description={marker.kategori}
            />
          ))}

          {userLocation && (
            <Marker
              coordinate={userLocation}
              title="Buradasınız"
              pinColor="blue"
            />
          )}
        </MapView>
      )}

      <View style={styles.buttonsWrapper}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {categories.map(cat => (
            <TouchableOpacity
              key={cat}
              style={[
                styles.categoryButton,
                selectedCategory === cat && styles.categoryButtonSelected,
              ]}
              onPress={() => {
                setSelectedCategory(cat);

                setTimeout(() => {
                  const selectedMarkers =
                    cat === 'Hepsi'
                      ? markers
                      : markers.filter(m => m.kategori.toLowerCase() === cat.toLowerCase());

                  if (selectedMarkers.length > 0 && mapRef.current) {
                    const coord = selectedMarkers[0].coordinate;
                    mapRef.current.animateToRegion(
                      {
                        latitude: coord.latitude,
                        longitude: coord.longitude,
                        latitudeDelta: 0.02,
                        longitudeDelta: 0.02,
                      },
                      1000
                    );
                  }
                }, 100);
              }}

            >
              <Text
                style={[
                  styles.categoryText,
                  selectedCategory === cat && styles.categoryTextSelected,
                ]}
              >
                {cat}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <View style={styles.cleanerDetailsWrapper}>
        <Text style={styles.cleanerDetailsTitle}>
          {selectedCategory === 'Hepsi'
            ? 'Tüm Temizlikçiler'
            : `${selectedCategory} Kategorisindeki Temizlikçiler`}
        </Text>
        <ScrollView style={styles.cleanerDetailsList}>
          {filteredData.length > 0 ? (
            filteredData.map(cleaner => (
              <View key={cleaner.id} style={styles.cleanerDetailItem}>
                <Text style={styles.cleanerName}>Ad: {cleaner.ad}</Text>
                <Text style={styles.cleanerCategory}>Kategori: {cleaner.kategori}</Text>
                <Text style={styles.cleanerPhone}>Telefon: {cleaner.telefon}</Text>
              </View>
            ))
          ) : (
            <Text style={styles.noDataText}>Bu kategoride temizlikçi bulunamadı.</Text>
          )}
        </ScrollView>
      </View>
    </View>
  );
};

const { height } = Dimensions.get('window');

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  map: {
    width: '100%',
    height: height * 0.4,
  },
  buttonsWrapper: {
    height: 60,
    paddingHorizontal: 10,
    paddingVertical: 10,
    backgroundColor: 'rgba(255,255,255,0.95)',
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 3,
  },
loadingContainer: {
  flex: 1,
  justifyContent: 'center',
  alignItems: 'center',
  backgroundColor: '#fff',
},
progressBar: {
  width: '80%',
  height: 14,
  backgroundColor: '#eee',
  borderRadius: 7,
  overflow: 'hidden',
  marginTop: 10,
},
progressBarFill: {
  height: '100%',
  backgroundColor: '#E9B3B3',
},

  categoryButton: {
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#eee',
    marginRight: 10,
  },
  categoryButtonSelected: {
    backgroundColor: '#E9B3B3',
  },

  loadingText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#E9B3B3',
  },

  categoryText: {
    color: '#333',
    fontWeight: 'bold',
  },
  categoryTextSelected: {
    color: '#fff',
  },
  cleanerDetailsWrapper: {
    flex: 1,
    padding: 10,
    backgroundColor: '#f9f9f9',
  },
  cleanerDetailsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#333',
  },
  cleanerDetailsList: {
    flex: 1,
  },
  cleanerDetailItem: {
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 10,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  cleanerName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#444',
  },
  cleanerCategory: {
    fontSize: 14,
    color: '#666',
    marginTop: 5,
  },
  cleanerPhone: {
    fontSize: 14,
    color: '#E9B3B3',
    marginTop: 5,
  },
  noDataText: {
    fontSize: 16,
    color: '#888',
    textAlign: 'center',
    marginTop: 20,
  },
});

export default MapScreen;
