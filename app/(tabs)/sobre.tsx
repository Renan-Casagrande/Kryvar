import { View, Text, StyleSheet, Image } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import AppHeader from "../components/AppHeader";

export default function Sobre() {
  return (
    <View style={styles.container}>

      <AppHeader title="📘 Sobre" />  

      <View style={styles.content}>
        <Image
            source={require("../../assets/images/logoSobre.png")}
            style={styles.logo}
        />        

        <Text style={styles.desc}>
           O Kryvar ajuda você a nunca esquecer datas importantes como aniversários, contas, financiamentos e eventos especiais.
        </Text>

        <View style={styles.box}>
            <Text style={styles.item}>🎂 Aniversários</Text>
            <Text style={styles.item}>💍 Casamentos</Text>
            <Text style={styles.item}>🏦 Financiamentos</Text>
            <Text style={styles.item}>💰 Contas</Text>
            <Text style={styles.item}>📅 Ciclos</Text>
        </View>

        <View style={styles.box}>
            <Text style={{fontWeight: "bold", fontSize:20}}>Com ele você pode:</Text>

            <Text style={styles.item}>• Registrar eventos importantes</Text>
            <Text style={styles.item}>• Controlar contas mensais</Text>
            <Text style={styles.item}>• Acompanhar financiamentos</Text>
            <Text style={styles.item}>• Monitorar ciclos</Text>
            <Text style={styles.item}>• Receber notificações no momento certo</Text>
            <Text style={styles.item}>• Adicionar observações e ícones personalizados</Text>            
        </View>

        <Text style={styles.version}>Versão 1.0</Text>

        <Text style={styles.dev}>Desenvolvido por:</Text>
        <Text style={styles.name}>Renan Casagrande</Text>

        <Text style={styles.email}>kryvar.app@gmail.com</Text>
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
    fontSize:26,
    fontWeight:"bold",   
    alignItems:"center",
    justifyContent:"center",
    padding: 20,
  },
  desc:{
    textAlign:"center",    
    color:"#555"
  },
  box:{
    marginTop:15,
    alignItems:"center",
    justifyContent:"center",
  },
  item:{
    fontSize:16,
    marginVertical:2
  },
  version:{
    marginTop:30,
    color:"#888"
  },
  dev:{
    marginTop:10,
    color:"#555"
  },
  name:{
    fontWeight:"bold"
  },
  email:{
    marginTop:10,
    color:"#007AFF",
    fontWeight:"bold"
  },
  logo:{
    width:240,
    height:120,
    marginBottom:10
  },
  content:{
    flex:1,
    alignItems:"center",
    justifyContent:"center",
    padding:20
    }
});