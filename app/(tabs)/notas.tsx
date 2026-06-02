import { View, Text, StyleSheet, FlatList, TextInput, Modal, TouchableOpacity, Alert } from 'react-native';
import { useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import FloatingButton from '../components/FloatingButton';
import AppHeader from "../components/AppHeader";

type Nota = {
  id: string;
  titulo: string;
  texto: string;
  dataCriacao: string;
  ultimaEdicao?: string;
  cor: string;
  favorita?: boolean;
};

const coresNotas = [
  "#FFF9C4",
  "#f5a0a0",
  "#f7c290",
  "#fcaac7",
  "#E1BEE7",
  "#BBDEFB",
  "#C8E6C9",
];

export default function Notas() {

  const [notas, setNotas] = useState<Nota[]>([]);
  const [busca, setBusca] = useState("");

  const [titulo, setTitulo] = useState("");
  const [texto, setTexto] = useState("");
  const [modalVisible, setModalVisible] = useState(false);
  const [notaSelecionada, setNotaSelecionada] = useState<Nota | null>(null);
  const [modoEdicao, setModoEdicao] = useState(false);
  const [corSelecionada, setCorSelecionada] = useState("#FFF9C4");
  const [favorita, setFavorita] = useState(false);

  useEffect(() => {
    carregarNotas();
  }, []);

  async function carregarNotas() {
    const dados = await AsyncStorage.getItem("notas");
    if (dados) setNotas(JSON.parse(dados));
  }

  // 🔍 FILTRO
  const notasFiltradas = notas.filter((nota) => {
  const buscaLower = busca.toLowerCase();

  return (
    nota.titulo.toLowerCase().includes(buscaLower) ||
    nota.texto.toLowerCase().includes(buscaLower)
  );
});

  async function salvarNota() {

    if (titulo.trim() === "") {
      Alert.alert("Título obrigatório", "Digite um título para a nota.");
      return;
    }

    let novasNotas: Nota[];

    if (notaSelecionada) {

      novasNotas = notas.map((n) =>
        n.id === notaSelecionada.id
          ? {
              ...n,
              titulo,
              texto,
              cor: corSelecionada,
              favorita: favorita,
              ultimaEdicao: new Date().toISOString(),
            }
          : n
      );

    } else {

      const novaNota: Nota = {
        id: Date.now().toString(),
        titulo,
        texto,
        dataCriacao: new Date().toISOString(),
        cor: corSelecionada,
        favorita: favorita,
      };

      novasNotas = [...notas, novaNota];
    }

    setNotas(novasNotas);
    await AsyncStorage.setItem("notas", JSON.stringify(novasNotas));

    Alert.alert("Sucesso", "Nota salva com sucesso!");

    limparCampos();
  }

  async function excluirNota() {

    if (!notaSelecionada) return;

    Alert.alert(
      "Excluir nota",
      "Tem certeza que deseja excluir?",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Excluir",
          style: "destructive",
          onPress: async () => {

            const novasNotas = notas.filter(n => n.id !== notaSelecionada.id);

            setNotas(novasNotas);
            await AsyncStorage.setItem("notas", JSON.stringify(novasNotas));

            Alert.alert("Sucesso", "Nota apagada com sucesso!");

            limparCampos();
          }
        }
      ]
    );
  }

  function abrirNota(nota: Nota) {

    setNotaSelecionada(nota);
    setCorSelecionada(nota.cor);
    setFavorita(nota.favorita || false);
    setTitulo(nota.titulo);
    setTexto(nota.texto);

    setModoEdicao(false);
    setModalVisible(true);
  }

  function limparCampos() {

    setTitulo("");
    setTexto("");
    setNotaSelecionada(null);
    setModoEdicao(false);
    setModalVisible(false);
  }

  function cancelarNota() {

    if (modoEdicao && (titulo !== "" || texto !== "")) {

      Alert.alert(
        "Descartar alterações?",
        "Você tem texto digitado.",
        [
          { text: "Continuar", style: "cancel" },
          {
            text: "Descartar",
            style: "destructive",
            onPress: limparCampos
          }
        ]
      );

      return;
    }

    setModalVisible(false);
  }

  return (

    <View style={{ flex: 1, backgroundColor: "#e8e9eb" }}>

      <AppHeader title="📝 Notas" />

      {/* 🔍 BUSCA */}
      <View style={{ padding: 10, paddingHorizontal: 25 }}>
        <TextInput
          placeholder="🔍 Buscar notas..."
          value={busca}
          onChangeText={setBusca}
          style={styles.inputBusca}
        />
      </View>

      <FlatList
        columnWrapperStyle={{
          justifyContent: "space-between",
          paddingHorizontal: 10
        }}

        data={[...notasFiltradas].sort((a, b) => {

          if ((b.favorita ? 1 : 0) !== (a.favorita ? 1 : 0)) {
            return (b.favorita ? 1 : 0) - (a.favorita ? 1 : 0);
          }

          return new Date(b.dataCriacao).getTime() - new Date(a.dataCriacao).getTime();

        })}

        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyTitle}>
              {busca ? "🔍 Nada encontrado" : "📝 Nenhuma nota ainda"}</Text>
            <Text style={styles.emptySubtitle}>Suas ideias começam aqui...</Text>
            <Text style={styles.emptySubtitle}>
              Toque no botão + para criar sua primeira nota
            </Text>
          </View>
        }

        numColumns={2}
        keyExtractor={(item) => item.id}

        renderItem={({ item }) => (

          <TouchableOpacity
            style={[styles.card, { backgroundColor: item.cor || "#FFF9C4" }]}
            onPress={() => abrirNota(item)}
          >

            <View style={styles.headerNota}>

              <Text style={styles.titulo}>
                {item.favorita ? "⭐ " : ""}{item.titulo}
              </Text>

              <View>
                <Text style={styles.data}>
                  {new Date(item.dataCriacao).toLocaleDateString('pt-BR')}
                </Text>
                <Text style={styles.edicao}>
                  {item.ultimaEdicao
                    ? `editado ${new Date(item.ultimaEdicao).toLocaleDateString()}`
                    : "sem edição"}
                </Text>
              </View>

            </View>

            <Text numberOfLines={1}>{item.texto}</Text>

          </TouchableOpacity>

        )}
      />

      <FloatingButton
        onPress={() => {

          setNotaSelecionada(null);
          setCorSelecionada("#FFF9C4");
          setTitulo("");
          setTexto("");
          setFavorita(false);
          setModoEdicao(true);
          setModalVisible(true);
        }}
      />

      <Modal visible={modalVisible} transparent animationType="fade">

        <TouchableOpacity
          style={styles.overlay}
          activeOpacity={1}
          onPress={() => setModalVisible(false)}
        >

          <TouchableOpacity
            activeOpacity={1}
            style={[styles.modal, { backgroundColor: corSelecionada }]}
            onPress={(e) => e.stopPropagation()}
          >

            {/* HEADER */}
            <View style={styles.header}>

              <Text style={styles.modalTitulo}>
                {notaSelecionada ? "📄 Nota" : "📝 Nova Nota"}
              </Text>

              {favorita && (
                <Text style={{fontSize:18, marginLeft:8, marginBottom: 5}}>
                  ⭐ 
                </Text>
              )}

              <TouchableOpacity
                style={styles.closeButton}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.closeText}>✕</Text>
              </TouchableOpacity>

            </View>


            {/* CAMPOS */}

            {modoEdicao && (
              <View style={styles.coresContainer}>
                {coresNotas.map((cor) => (
                  <TouchableOpacity
                    key={cor}
                    style={[
                      styles.corBolinha,
                      { backgroundColor: cor },
                      corSelecionada === cor && styles.corSelecionada
                    ]}
                    onPress={() => setCorSelecionada(cor)}
                  />
                ))}
              </View>
            )}

            {modoEdicao && (
              <TouchableOpacity
                onPress={() => setFavorita(!favorita)}
                style={{marginBottom:10}}
              >
                <Text style={{fontSize:16}}>
                  {favorita ? "⭐ Favorita" : "☆ Marcar como favorita"}
                </Text>
              </TouchableOpacity>
            )}

            <TextInput
              placeholder="Título"
              value={titulo}
              onChangeText={setTitulo}
              style={styles.inputTitulo}
              editable={modoEdicao}
            />

            <TextInput
              placeholder="Escreva sua nota..."
              value={texto}
              onChangeText={setTexto}
              multiline
              style={styles.inputTexto}
              editable={modoEdicao}
            />


            {/* AÇÕES */}

            <View style={styles.actions}>

              {!modoEdicao ? (

                <>
                  <TouchableOpacity
                    style={styles.iconAction}
                    onPress={() => setModoEdicao(true)}
                  >
                    <Text style={styles.iconEdit}>✏️</Text>
                  </TouchableOpacity>

                  {notaSelecionada && (
                    <TouchableOpacity
                      style={styles.iconAction}
                      onPress={excluirNota}
                    >
                      <Text style={styles.iconDelete}>🗑️</Text>
                    </TouchableOpacity>
                  )}
                </>

              ) : (

                <View style={styles.botoesEdicao}>

                  <TouchableOpacity
                    style={styles.cancelar}
                    onPress={cancelarNota}
                  >
                    <Text style={{color:"white", fontSize:16}}>Cancelar</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.salvar}
                    onPress={salvarNota}
                  >
                    <Text style={{color:"white", fontSize:16}}>Salvar</Text>
                  </TouchableOpacity>

                </View>

              )}

            </View>

          </TouchableOpacity>

        </TouchableOpacity>

      </Modal>

    </View>
  );
}

const styles = StyleSheet.create({

  card: {
    width: "48%",
    padding: 12,
    borderRadius: 10,    
    marginTop: 20,
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },

  inputBusca: {
    backgroundColor: "#fff",
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: "#ccc",
  },

  headerNota: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 5
  },

  titulo: {
    fontWeight: "bold",
    fontSize: 16,
    flex: 1
  },

  data: {
    fontSize: 10,
    color: "#050505",
    textAlign: "right"
  },

  edicao: {
    fontSize: 9,
    color: "#4d4c4c",
    textAlign: "right"
  },

  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "center",
    padding: 20
  },

  modal: {
    backgroundColor: "white",
    borderRadius: 10,
    padding: 20
  },

  modalTitulo: {
    fontSize: 20,
    textAlign: "center",
    marginBottom: 5
  },

  inputTitulo: {
    backgroundColor: "white",
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 8,
    padding: 10,
    marginBottom: 10
  },

  inputTexto: {
    backgroundColor: "white",
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 8,
    padding: 10,
    height: 120,
    textAlignVertical: "top"
  },

  botoes: {
    marginTop: 15,
    gap: 8    
  },

  cancelar: {
    backgroundColor: "#777",
    padding: 12,
    borderRadius: 8,
    alignItems: "center"    
  },

  salvar: {
    backgroundColor: "#007AFF",
    padding: 12,
    borderRadius: 8,
    alignItems: "center"
  },

  editar: {
    backgroundColor: "#f39c12",
    padding: 12,
    borderRadius: 8,
    alignItems: "center"
  },

  excluir: {
    backgroundColor: "#e74c3c",
    padding: 12,
    borderRadius: 8,
    alignItems: "center"
  },

  header: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 10
  },

  closeButton: {
    position: "absolute",
    right: 0,
    top: 0,
    padding: 6
  },

  closeText: {
    fontSize: 22,
    fontWeight: "600",
    color: "#333"
  },

  actions: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 20
  },

  iconAction: {
    marginHorizontal: 18
  },

  iconEdit: {
    fontSize: 25
  },

  iconDelete: {
    fontSize: 25
  },

  botoesEdicao: {
    flexDirection: "row",
    justifyContent: "center",        
    gap: 10
  },

  coresContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 10
  },

  corBolinha: {
    width: 28,
    height: 28,
    borderRadius: 14,
    marginBottom: 10
  },

  corSelecionada: {
    borderWidth: 3,
    borderColor: "#333"
  },

  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 100,
  },

  emptyTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 5,
  },

  emptySubtitle: {
    fontSize: 14,
    color: "#666",
  },

});