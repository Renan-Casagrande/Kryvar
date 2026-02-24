import DateTimePicker from "@react-native-community/datetimepicker";
import { useRoute, useNavigation, useFocusEffect } from "@react-navigation/native";
import { useContext, useState, useCallback, useEffect, } from "react";
import {
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  Modal,
  ScrollView,
  Alert,
} from "react-native";
import { EventosContext } from "../../context/EventosContext";
import { Picker } from "@react-native-picker/picker";

type TipoEvento =
  | "aniversario"
  | "casamento"
  | "outro"
  | "financiamento"
  | "conta_mensal";

export default function Add() {
  const { adicionarEvento, editarEvento } = useContext(EventosContext);

  const [nome, setNome] = useState("");
  const [tipo, setTipo] = useState<TipoEvento>("aniversario");

  const [data, setData] = useState(new Date());
  const [dataInicio, setDataInicio] = useState(new Date());
  const [dataFinal, setDataFinal] = useState(new Date());

  const [valor, setValor] = useState("");
  const [diaVencimento, setDiaVencimento] = useState("");
  const [observacoes, setObservacoes] = useState("");

  const [pickerMode, setPickerMode] = useState<"data" | "inicio" | "final" | null>(null);

  const [icone, setIcone] = useState<string | null>(null);
  const [modalIcone, setModalIcone] = useState(false);

  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [eventoEditando, setEventoEditando] = useState<any>(null);  

  const iconesDisponiveis = [
    "🎂","💍","🏦","🧾","📌",
    "❤️","👨‍👩‍👧","💼","📚","🎓",
    "🩺","🦷","🏋️","🏠","🚗",
    "💡","💧","💳","📱","🐶",
    "🎉","⭐","🎮","🏖️","✈️"
  ];
// teste git
  const route = useRoute<any>();
  const navigation = useNavigation<any>();  
  
  useFocusEffect(
    useCallback(() => {
      try {
        const params = route.params as any;
        const evento = params?.evento;

        if (evento) {
          setEventoEditando(evento);
          console.log("📝 Modo EDIÇÃO - params recebidos:", evento);

          const dataValida = evento.data && !isNaN(Date.parse(evento.data))
            ? new Date(evento.data)
            : new Date();
          const inicioValida = evento.dataInicio && !isNaN(Date.parse(evento.dataInicio))
            ? new Date(evento.dataInicio)
            : new Date();
          const finalValida = evento.dataFinal && !isNaN(Date.parse(evento.dataFinal))
            ? new Date(evento.dataFinal)
            : new Date();

          setNome(evento.nome || "");
          setTipo(evento.tipo || "aniversario");
          setIcone(evento.icone ?? null);
          setObservacoes(evento.observacoes ?? "");
          setData(dataValida);
          setDataInicio(inicioValida);
          setDataFinal(finalValida);
          setValor(evento.valor ?? "");
          setDiaVencimento(evento.diaVencimento ?? "");
        } else {
          console.log("🆕 Modo NOVO - limpando tudo");
          setNome("");
          setTipo("aniversario");
          setIcone(null);
          setObservacoes("");
          setValor("");
          setDiaVencimento("");
          setData(new Date());
          setDataInicio(new Date());
          setDataFinal(new Date());
          setPickerMode(null);
          setEventoEditando(null);
        }
      } catch (erro) {
        console.error("ERRO GRAVE NO useFocusEffect:", erro);
        Alert.alert("Erro", "Não foi possível carregar o evento. Tente novamente.");
      }
    }, [route.params])
  );

  const validateForm = () => {
    const newErrors: { [key: string]: string } = {};

    if (!nome.trim()) {
      newErrors.nome = 'Nome é obrigatório';
    }

    // Para data normal (aniversário/casamento/outro): obrigatória
    if (tipo === 'aniversario' || tipo === 'casamento' || tipo === 'outro') {
      if (!data || isNaN(data.getTime())) {
        newErrors.data = 'Data é obrigatória';
      }
    }

    // Para financiamento: inicial e final obrigatórias
    if (tipo === 'financiamento') {
      if (!dataInicio || isNaN(dataInicio.getTime())) {
        newErrors.dataInicio = 'Data inicial é obrigatória';
      }
      if (!dataFinal || isNaN(dataFinal.getTime())) {
        newErrors.dataFinal = 'Data final é obrigatória';
      }
    }

    // Conta mensal
    if (tipo === 'conta_mensal') {
      // Aceita vírgula ou ponto como decimal
      const valorLimpo = valor.trim().replace(',', '.');
      if (!valor.trim() || isNaN(Number(valorLimpo))) {
        newErrors.valor = 'Valor é obrigatório e deve ser número (ex: 147,74 ou 147.74)';
      }

      const dia = Number(diaVencimento);
      if (!diaVencimento.trim() || isNaN(dia) || dia < 1 || dia > 31) {
        newErrors.diaVencimento = 'Dia do vencimento válido (1-31)';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  function handleSave() {
    if (!validateForm()) {
      Alert.alert(
        'Campos obrigatórios',
        'Preencha todos os campos obrigatórios antes de salvar.',
        [{ text: 'OK' }]
      );
      return;
    }

    const eventoBase: any = eventoEditando ? { ...eventoEditando } : {};

    eventoBase.id = eventoEditando ? eventoEditando.id : Date.now();
    eventoBase.nome = nome;
    eventoBase.tipo = tipo;
    eventoBase.icone = icone;
    eventoBase.observacoes = observacoes;

    if (tipo !== 'financiamento' && tipo !== 'conta_mensal') {
      eventoBase.data = data.toISOString();
      delete eventoBase.dataInicio;
      delete eventoBase.dataFinal;
      delete eventoBase.valor;
      delete eventoBase.diaVencimento;
    }

    if (tipo === 'financiamento') {
      eventoBase.dataInicio = dataInicio.toISOString();
      eventoBase.dataFinal = dataFinal.toISOString();
      delete eventoBase.data;
      delete eventoBase.valor;
      delete eventoBase.diaVencimento;
    }

    if (tipo === 'conta_mensal') {
      eventoBase.valor = valor;
      eventoBase.diaVencimento = diaVencimento;
      delete eventoBase.data;
      delete eventoBase.dataInicio;
      delete eventoBase.dataFinal;
    }

    if (eventoEditando) {
      editarEvento(eventoBase);
    } else {
      adicionarEvento(eventoBase);
    }    

    navigation.setParams({ evento: undefined });

    navigation.goBack();
  }
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Adicionar Evento</Text>

      <Text style={styles.label}>
        Nome {errors.nome ? <Text style={{ color: 'red' }}>*</Text> : null}
      </Text>
      <TextInput
        placeholder="Nome do evento..."
        style={styles.input}
        value={nome}
        onChangeText={setNome}
      />

      <View style={styles.row}>
        <View style={[styles.half, { width: "55%" }]}>
          <Text style={styles.label}>Tipo:</Text>
          <View style={styles.pickerBox}>
            <Picker selectedValue={tipo} onValueChange={setTipo}>
              <Picker.Item label="🎂 Aniversário" value="aniversario" />
              <Picker.Item label="💍 Casamento" value="casamento" />
              <Picker.Item label="📌 Outro" value="outro" />
              <Picker.Item label="🏦 Financiamento" value="financiamento" />
              <Picker.Item label="🧾 Conta Mensal" value="conta_mensal" />
            </Picker>
          </View>
        </View>

        <View style={[styles.half, { width: "35%" }]}>
          <Text style={styles.label}>Personalizar Ícone:</Text>
          <TouchableOpacity
            style={styles.pickerBoxIcone}
            onPress={() => setModalIcone(true)}
          >
            <Text style={{ fontSize: 26 }}>
              {icone ? icone : "..."}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* DATA NORMAL */}
      { tipo !== "financiamento" && tipo !== "conta_mensal" && (
        <>
          <Text style={styles.label}>
            Data {errors.data ? <Text style={{ color: 'red' }}>*</Text> : null}
          </Text>
          <TouchableOpacity
            style={styles.input}
            onPress={() => setPickerMode("data")}
          >
            <Text>{data.toLocaleDateString("pt-BR")}</Text>
          </TouchableOpacity>          
        </>
      )}

      {/* FINANCIAMENTO */}
      {tipo === "financiamento" && (
        <>
          <Text style={styles.label}>
            Data Inicial {errors.dataInicio ? <Text style={{ color: 'red' }}>*</Text> : null}
          </Text>
          <TouchableOpacity
            style={styles.input}
            onPress={() => setPickerMode("inicio")}
          >
            <Text>{dataInicio.toLocaleDateString("pt-BR")}</Text>
          </TouchableOpacity>          

          <Text style={styles.label}>
            Data Final {errors.dataFinal ? <Text style={{ color: 'red' }}>*</Text> : null}
          </Text>
          <TouchableOpacity
            style={styles.input}
            onPress={() => setPickerMode("final")}
          >
            <Text>{dataFinal.toLocaleDateString("pt-BR")}</Text>
          </TouchableOpacity>          
        </>
      )}

      {/* CONTA MENSAL */}
      {tipo === "conta_mensal" && (
        <>
          <Text style={styles.label}>
            Valor {errors.valor ? <Text style={{ color: 'red' }}>*</Text> : null}
          </Text>
          <TextInput
            placeholder="Digite o valor..."
            style={styles.input}
            keyboardType="numeric"
            value={valor}
            onChangeText={setValor}
          />          

          <Text style={styles.label}>
            Dia do vencimento {errors.diaVencimento ? <Text style={{ color: 'red' }}>*</Text> : null}
          </Text>
          <TextInput
            placeholder="(ex: 10)"
            style={styles.input}
            keyboardType="numeric"
            value={diaVencimento}
            onChangeText={setDiaVencimento}
          />          
        </>
      )}

      {/* OBSERVAÇÕES */}
      <Text style={styles.label}>Observações (opcional)</Text>
      <TextInput
        style={[styles.input, styles.textArea]}
        value={observacoes}
        onChangeText={setObservacoes}
        placeholder="Escreva algo se quiser..."
        multiline
        numberOfLines={4}
      />

      {/* DATE PICKER */}
      {pickerMode && (
        <DateTimePicker
          value={
            pickerMode === "data" ? data :
            pickerMode === "inicio" ? dataInicio :
            dataFinal
          }
          mode="date"
          display={Platform.OS === "ios" ? "spinner" : "default"}
          onChange={(event, selectedDate) => {
            if (!selectedDate) {
              setPickerMode(null);
              return;
            }
            if (pickerMode === "data") setData(selectedDate);
            if (pickerMode === "inicio") setDataInicio(selectedDate);
            if (pickerMode === "final") setDataFinal(selectedDate);
            setPickerMode(null);
          }}
        />
      )}

      {/* MODAL ÍCONE */}
      <Modal visible={modalIcone} transparent animationType="fade">
        <TouchableOpacity
          style={styles.overlay}
          activeOpacity={1}
          onPress={() => setModalIcone(false)}
        >
          <TouchableOpacity activeOpacity={1} style={styles.modalContent}>
            <Text style={styles.title}>Escolha um ícone</Text>
            <ScrollView>
              <View style={styles.iconGrid}>
                {iconesDisponiveis.map((item) => (
                  <TouchableOpacity
                    key={item}
                    style={styles.iconItem}
                    onPress={() => {
                      setIcone(item);
                      setModalIcone(false);
                    }}
                  >
                    <Text style={{ fontSize: 28 }}>{item}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <TouchableOpacity
                style={styles.useDefault}
                onPress={() => {
                  setIcone(null);
                  setModalIcone(false);
                }}
              >
                <Text style={{ fontWeight: "bold" }}>Usar padrão do tipo</Text>
              </TouchableOpacity>
            </ScrollView>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      <TouchableOpacity style={styles.button} onPress={handleSave}>
        <Text style={styles.buttonText}>Salvar</Text>
      </TouchableOpacity>
    </View>
  );
}

// Seu styles (mantive igual)
const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#f8f8f8',
    marginTop: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 20,
    textAlign: "center",
  },
  label: {
    marginBottom: 5,
    fontSize: 14,
    color: "#444",
  },
  input: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 8,
    padding: 12,
    marginBottom: 15,
    fontSize: 16,
  },
  textArea: {
    height: 100,
    textAlignVertical: "top",
  },
  button: {
    backgroundColor: "#007AFF",
    padding: 15,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 10,
  },
  buttonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  half: {
    width: "48%",
  },
  pickerBox: {
    borderColor: "#ccc",
    height: 50,
    justifyContent: "center",
  },
  pickerBoxIcone: {
    borderWidth: 1,
    borderColor: "#ccc",
    height: 50,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 100,
  },
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContent: {
    width: "90%",
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 20,
    maxHeight: "80%",
  },
  iconGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  iconItem: {
    width: "18%",
    alignItems: "center",
    marginBottom: 15,
  },
  useDefault: {
    marginTop: 10,
    padding: 15,
    alignItems: "center",
    borderTopWidth: 1,
    borderColor: "#eee",
  },
});