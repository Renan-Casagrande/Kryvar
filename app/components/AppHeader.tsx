import { View, Text, StyleSheet, Image } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type Props = {
  title: string;
  icon?: any;
};

export default function AppHeader({ title, icon }: Props) {
  return (
    <SafeAreaView edges={["top"]} style={styles.safe}>
      
      <View style={styles.container}>

        <View style={styles.header}>
          {icon && (
            <Image source={icon} style={styles.icon} />
          )}
          <Text style={styles.title}>{title}</Text>
        </View>

        <Text style={styles.descricao}>
          Gerencie suas datas importantes, contas e compromissos em um só lugar.
        </Text>

      </View>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
  backgroundColor: "#d4d2d2",
},

container: {
  alignItems: "center",
  paddingBottom: 10,
},

header: {
  paddingTop: 5,
  flexDirection: "row",
  alignItems: "center",
  justifyContent: "center",
},

title: {
  fontSize: 24,
  fontWeight: "bold",
  marginLeft: 6,
},

icon: {
  width: 30,
  height: 30,
},

descricao: {
  fontSize: 13,
  color: "#555",
  marginTop: 4,
  textAlign: "center",
  paddingHorizontal: 20,
},
});