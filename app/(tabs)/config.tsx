import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import AppHeader from "../components/AppHeader";
import { router } from "expo-router";

export default function Config() {
  return (
    <View style={styles.container}>
      
      <AppHeader title="⚙ Configurações" />

      <TouchableOpacity 
        style={styles.item}
        onPress={() => router.push("/sobre")}
        >
        <View style={styles.row}>
          <Ionicons name="information-circle-outline" size={22} color="#555" />
          <Text style={styles.text}>Sobre o app</Text>
        </View>

        <Ionicons name="chevron-forward-outline" size={20} color="#999" />
      </TouchableOpacity>

      <TouchableOpacity 
        style={styles.item}
        onPress={() => router.push("/privacidade")}
        >
        <View style={styles.row}>
          <Ionicons name="shield-checkmark-outline" size={22} color="#555" />
          <Text style={styles.text}>Privacidade</Text>
        </View>

        <Ionicons name="chevron-forward-outline" size={20} color="#999" />
      </TouchableOpacity>

      <Text style={styles.version}>Versão 1.0</Text>

    </View>
  );
}

const styles = StyleSheet.create({

  container: {
    flex: 1,
    backgroundColor: "#e8e9eb",   
  },

  title: {
    fontSize: 22,
    fontWeight: "bold",
    marginBottom: 25,
  },

  item: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical:20,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
    padding: 10,
  },

  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },

  text: {
    fontSize: 17,
  },

  version: {
    marginTop: 30,
    color: "#777",
    fontSize: 14,
    padding: 20,    
  },

});