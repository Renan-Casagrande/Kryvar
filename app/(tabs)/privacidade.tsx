import { View, Text, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import AppHeader from "../components/AppHeader";

export default function Privacidade() {
  return (
    <View style={styles.container}>

      <AppHeader title="🛡 Privacidade" />

      <View style={styles.content}>
        <Ionicons name="lock-closed-outline" size={60} color="#007AFF" />

        <Text style={styles.title}>Privacidade</Text>

        <Text style={styles.text}>
            O aplicativo Kryvar não coleta dados pessoais.
        </Text>

        <Text style={styles.text}>
            Todas as informações são armazenadas apenas
            no dispositivo do usuário.
        </Text>

        <Text style={styles.text}>
            Nenhum dado é enviado para servidores externos.
        </Text>

        <Text style={styles.textCont}>
            Para dúvidas ou contato:
        </Text>

        <Text style={styles.email}>
            kryvar.app@gmail.com
        </Text>
      </View>

    </View>
  );
}

const styles = StyleSheet.create({

  container:{
    flex:1,  
    backgroundColor:"#e8e9eb"
  },

  title:{
    fontSize:24,
    fontWeight:"bold",
    marginTop:20,
    alignItems:"center",
    justifyContent:"center",
  },

  text:{
    textAlign:"center",
    marginTop:10,
    color:"#555"
  },
  textCont:{
    textAlign:"center",
    marginTop:50,
    color:"#555"
  },

  email:{
    marginTop:10,
    color:"#007AFF",
    fontWeight:"bold"
  },
  content:{
    flex:1,
    alignItems:"center",
    justifyContent:"center",
    padding:20
    }

});