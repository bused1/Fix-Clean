import React from "react";
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Image, ImageBackground } from "react-native";
import { useNavigation } from "@react-navigation/native";

const categories = [
  { name: "Temizlik", image: require("../../assets/images/temizlik.jpg") },
  { name: "Tamir", image: require("../../assets/images/tamir.png") },
  { name: "Nakliye", image: require("../../assets/images/nakliye.jpg") },
  { name: "Boyacı", image: require("../../assets/images/boyaci.jpg") },
  { name: "Dekorasyon", image: require("../../assets/images/dekorasyon.webp") },
  { name: "Oto Tamir", image: require("../../assets/images/ototamir.jpg") },
];

export default function AnaSayfa() {
  const navigation = useNavigation();

  return (
      <ImageBackground
                  source={require('../../assets/images/arkaplan2.jpg')}
                  style={styles.background}
                  resizeMode="cover"
                >
    <ScrollView contentContainerStyle={styles.overlay}>
        <Text style={styles.title}>HOŞGELDİNİZ</Text>
        <Text style={styles.subtitle}>Almak İstediğiniz Hizmeti Seçiniz</Text>


      <View style={styles.grid}>
        {categories.map((item, index) => (
          <TouchableOpacity
            key={index}
            style={styles.card}
            onPress={() => navigation.navigate("Ara")}
            activeOpacity={0.8}
          >
            <Image source={item.image} style={styles.image} />
            <Text style={styles.label}>{item.name}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </ScrollView>
        </ImageBackground>

  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    alignItems: "center",
  },
   background: {
        flex: 1,
        justifyContent: 'center',
      },
      overlay: {
        flex: 1,
        backgroundColor: 'rgba(255, 255, 255, 0.8)',
        padding: 24,
        justifyContent: 'center',
      },
 title: {
   fontSize: 24,
   fontWeight: "bold",
   fontFamily: "cursive",
   color: "#444",
   marginTop: 50,
   textAlign: "center",
 },
 subtitle: {
   fontSize: 20,
   fontFamily: "cursive",
   color: "#666",
   marginBottom: 30,
   marginTop:8,
   textAlign: "center",
 },

  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  card: {
    backgroundColor: "#fff",
    width: "47%",
    borderRadius: 12,
    marginBottom: 16,
    marginTop:5,
    elevation: 4,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    alignItems: "center",
    padding: 10,
  },
  image: {
    width: 120,
    height: 100,
    resizeMode: "cover",
    borderRadius: 10,
  },
  label: {
    marginTop: 10,
    fontSize: 16,
    fontFamily: "cursive",
    color: "#E9B3B3",
    textAlign: "center",
  },
});
