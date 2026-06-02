import DateTimePicker from "@react-native-community/datetimepicker";
import { useRoute, useNavigation, useFocusEffect } from "@react-navigation/native";
import { useContext, useState, useEffect, useCallback } from "react";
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
import AppHeader from "../components/AppHeader";
import { 
  cancelarNotificacoes,
  agendarDataUnica,     // nova
  agendarVencimento,     // nova
  agendarCiclo           // nova
} from "../../helpers/notificacoes";
import * as Notifications from "expo-notifications";

// Tipos de eventos disponíveis
type TipoEvento =
  | "aniversario"
  | "casamento"
  | "outro"
  | "financiamento"
  | "conta_mensal"
  | "ciclo";

// Tela de adição/edição de eventos
export default function Add() {
  const { adicionarEvento, editarEvento, eventos } = useContext(EventosContext);
  const route = useRoute<any>();
  const navigation = useNavigation<any>(); 

  const [nome, setNome] = useState("");
  const [tipo, setTipo] = useState<TipoEvento>("aniversario");
  const [apelido, setApelido] = useState("");

  const [data, setData] = useState(new Date());
  const [dataInicio, setDataInicio] = useState(new Date());
  const [dataFinal, setDataFinal] = useState(new Date());

  const [valor, setValor] = useState("");
  const [diaVencimento, setDiaVencimento] = useState("");
  const [observacoes, setObservacoes] = useState("");

  const [duracaoCiclo, setDuracaoCiclo] = useState<number | "">("");
  const [duracaoPeriodo, setDuracaoPeriodo] = useState<number | "">("");

  const [pickerMode, setPickerMode] = useState<"data" | "inicio" | "final" | null>(null);

  const [icone, setIcone] = useState<string | null>(null);
  const [modalIcone, setModalIcone] = useState(false);

  const [errors, setErrors] = useState<{ [key: string]: boolean }>({});
  const [eventoEditando, setEventoEditando] = useState<any>(null); 
  const [isSaving, setIsSaving] = useState(false);
  
  const [notifHoje, setNotifHoje] = useState(true);
  const [notifUmDia, setNotifUmDia] = useState(true);
  const [notifTresDias, setNotifTresDias] = useState(false); 
  const [notifSeteDias, setNotifSeteDias] = useState(true);
  const [notifUmMes, setNotifUmMes] = useState(false);

  const iconesDisponiveis = [
    "🎂","💍","🏦","🧾","📌",
    "❤️","👨‍👩‍👧","💼","📚","🎓",
    "🩺","🦷","🏋️","🏠","🚗",
    "💡","💧","💳","📱","🐶",
    "🎉","⭐","🎮","🏖️","✈️"
  ];   
  
  // Carrega os dados para edição
  useFocusEffect(
    useCallback(() => {
      try {
        const params = route.params as any;
        const evento = params?.evento;

        if (evento) {
          console.log("Evento carregado no edit:", evento);
          console.log("Apelido carregado:", evento.apelido);

          setEventoEditando(evento);   
          
          if (evento.notificacoes) {
            setNotifHoje(evento.notificacoes.hoje ?? true);
            setNotifUmDia(evento.notificacoes.umDia ?? true);
            setNotifTresDias(evento.notificacoes.tresDias ?? false);
            setNotifSeteDias(evento.notificacoes.seteDias ?? true);
            setNotifUmMes(evento.notificacoes.umMes ?? false);
          }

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
          setApelido(evento.apelido || "");

          if (evento.tipo === 'ciclo') {
            const dataUltima = evento.dataUltimaOcorrencia && !isNaN(Date.parse(evento.dataUltimaOcorrencia))
              ? new Date(evento.dataUltimaOcorrencia)
              : new Date();  // fallback pra hoje se inválido
            setDataInicio(dataUltima);  // carrega a data salva
            setDuracaoCiclo(evento.duracaoCiclo ?? "");  // carrega o número salvo ou vazio
            setDuracaoPeriodo(evento.duracaoPeriodo ?? "");  // carrega o número salvo ou vazio
          }
        } else {          
          // Reset para novo evento
          setNome("");
          setTipo("aniversario");
          setApelido("");
          setIcone(null);
          setObservacoes("");
          setValor("");
          setDiaVencimento("");
          setDuracaoCiclo("");
          setDuracaoPeriodo("");
          setData(new Date());
          setDataInicio(new Date());
          setDataFinal(new Date());
          setPickerMode(null);
          setEventoEditando(null);
        }
      } catch (erro) {        
        Alert.alert("Erro", "Não foi possível carregar o evento.");
      }
    }, [route.params])
  );

  useEffect(() => {
    if (eventoEditando) return; // ← NÃO altera notificações se estiver editando

    if (tipo === "aniversario" || tipo === "casamento" || tipo === "outro") {
      setNotifHoje(true)
      setNotifUmDia(true)
      setNotifSeteDias(true)
      setNotifTresDias(false)
      setNotifUmMes(false)
    } 
    else if (tipo === "conta_mensal" || tipo === "financiamento" || tipo === "ciclo") {
      setNotifHoje(true)
      setNotifUmDia(true)
      setNotifSeteDias(true)
      setNotifTresDias(false)
      setNotifUmMes(false)
    }

  }, [tipo, eventoEditando])

  // Validação do formulário
  const validateForm = () => {
    const newErrors: { [key: string]: boolean } = {};

    if (!nome.trim()) {
      newErrors.nome = true;
    }

    // Para data normal (aniversário/casamento/outro): obrigatória
    if (tipo === 'aniversario' || tipo === 'casamento' || tipo === 'outro') {
      if (!data || isNaN(data.getTime())) {
        newErrors.data = true;
      }
    }

    // Para financiamento: inicial e final obrigatórias e valor
    if (tipo === 'financiamento') {
      if (!dataInicio || isNaN(dataInicio.getTime())) {
        newErrors.dataInicio = true;
      }
      if (!dataFinal || isNaN(dataFinal.getTime())) {
        newErrors.dataFinal = true;
      }
      const valorLimpo = valor.trim().replace(',', '.');
      if (!valor.trim() || isNaN(Number(valorLimpo))) {
        newErrors.valor = true;
      }
    }

    // Conta mensal
    if (tipo === 'conta_mensal') {
      // Aceita vírgula ou ponto como decimal
      const valorLimpo = valor.trim().replace(',', '.');
      if (!valor.trim() || isNaN(Number(valorLimpo))) {
        newErrors.valor = true;
      }

      const dia = Number(diaVencimento);
      if (!diaVencimento.trim() || isNaN(dia) || dia < 1 || dia > 31) {
        newErrors.diaVencimento = true;
      }
    }

    // Ciclo
    if (tipo === 'ciclo') {
      if (!dataInicio || isNaN(dataInicio.getTime())) {
        newErrors.dataUltimaOcorrencia = true;  // nome do erro igual ao campo
      }
      if (!duracaoCiclo || duracaoCiclo <= 0) {
        newErrors.duracaoCiclo = true;
      }
      if (!duracaoPeriodo || duracaoPeriodo <= 0) {
        newErrors.duracaoPeriodo = true;
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Salva o evento (novo ou editado)
  async function handleSave() {
    if (isSaving) {
      console.log("🚫 Já está salvando, ignorado");
      return;
    }

    setIsSaving(true);
    console.log("🔥 HANDLE SAVE DISPARADO");

    const eventoBase: any = eventoEditando ? { ...eventoEditando } : {};

    eventoBase.id = eventoEditando ? eventoEditando.id : Date.now().toString();
    eventoBase.nome = nome;
    eventoBase.tipo = tipo;
    eventoBase.icone = icone;
    eventoBase.observacoes = observacoes;
    eventoBase.apelido = apelido || undefined;

    eventoBase.notificacoes = {
      hoje: notifHoje,
      umDia: notifUmDia,
      tresDias: notifTresDias,
      seteDias: notifSeteDias,
      umMes: notifUmMes
    };

    if (tipo !== 'financiamento' && tipo !== 'conta_mensal') {
      eventoBase.data = data;
      delete eventoBase.dataInicio;
      delete eventoBase.dataFinal;
      delete eventoBase.valor;
      delete eventoBase.diaVencimento;
    }

    if (tipo === 'financiamento') {
      eventoBase.dataInicio = dataInicio.toISOString();
      eventoBase.dataFinal = dataFinal.toISOString();
      eventoBase.valor = valor;      
      eventoBase.diaVencimento = dataInicio.getDate();
      delete eventoBase.data;
    }

    if (tipo === 'conta_mensal') {
      eventoBase.valor = valor;
      eventoBase.diaVencimento = diaVencimento;
      delete eventoBase.data;
      delete eventoBase.dataInicio;
      delete eventoBase.dataFinal;
    }

    if (tipo === 'ciclo') {
      eventoBase.dataUltimaOcorrencia = dataInicio.toISOString();
      eventoBase.duracaoCiclo = duracaoCiclo;
      eventoBase.duracaoPeriodo = duracaoPeriodo;

      delete eventoBase.data;
      delete eventoBase.dataFinal;
      delete eventoBase.valor;
      delete eventoBase.diaVencimento;
    }

    try {
      if (eventoEditando) {
        console.log("[EDIÇÃO] Editando evento...");
        await editarEvento(eventoBase);
      } else {
        console.log("[CRIAÇÃO] Adicionando novo evento...");
        await adicionarEvento(eventoBase);
      }   
      
      navigation.setParams({ evento: undefined });
      navigation.navigate("index");

    } catch (err) {
      console.error("Erro ao salvar/agendar:", err);
      Alert.alert("Erro", "Não foi possível salvar o evento.");
    } finally {
      setIsSaving(false);
    }
  }

  function getPlaceholderNome(tipo: string) {
    switch (tipo) {
      case "aniversario":
        return "Nome da pessoa (ex: João)";
      case "casamento":
        return "Nome do casal ou pessoa";
      case "outro":
        return "Ex: Festa, Viagem, Academia";
      case "conta_mensal":
        return "Ex: Água, Luz, Internet";
      case "financiamento":
        return "Ex: Carro, Celular, Casa";
      case "ciclo":
        return "Ex: Ciclo, Saúde";
      default:
        return "Nome";
    }
  }

  // Renderização do formulário
  return (
    <View style={styles.container}>
      <AppHeader title="➕ Adicionar Evento" />

      <ScrollView
        style={styles.formulario}
        contentContainerStyle={{ paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.label}>
          Nome: {errors.nome ? <Text style={{ color: 'red' }}>*</Text> : null}
        </Text>
        <TextInput
          placeholder={getPlaceholderNome(tipo)}
          style={styles.input}
          value={nome}
          onChangeText={setNome}
        />

        {/* NOTIFICAÇÕES */}
        <Text style={styles.label}>🔔 Notificações:</Text>

        { (tipo === 'aniversario' || tipo === 'casamento' || tipo === 'outro') && (
          <>
            <View style={styles.notifRow}>
              <TouchableOpacity style={styles.checkboxRow} onPress={() => setNotifHoje(!notifHoje)}>
                <Text style={styles.checkbox}>{notifHoje ? "☑" : "☐"}</Text>
                <Text>No dia</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.checkboxRow} onPress={() => setNotifUmDia(!notifUmDia)}>
                <Text style={styles.checkbox}>{notifUmDia ? "☑" : "☐"}</Text>
                <Text>1 dia antes</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.notifRow}>
              <TouchableOpacity style={styles.checkboxRow} onPress={() => setNotifSeteDias(!notifSeteDias)}>
                <Text style={styles.checkbox}>{notifSeteDias ? "☑" : "☐"}</Text>
                <Text>7 dias antes</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.checkboxRow} onPress={() => setNotifUmMes(!notifUmMes)}>
                <Text style={styles.checkbox}>{notifUmMes ? "☑" : "☐"}</Text>
                <Text>1 mês antes</Text>
              </TouchableOpacity>
            </View>
          </>
        )}

        { (tipo === 'conta_mensal' || tipo === 'financiamento') && (
          <>
            <View style={styles.notifRow}>
              <TouchableOpacity style={styles.checkboxRow} onPress={() => setNotifHoje(!notifHoje)}>
                <Text style={styles.checkbox}>{notifHoje ? "☑" : "☐"}</Text>
                <Text>No dia</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.checkboxRow} onPress={() => setNotifUmDia(!notifUmDia)}>
                <Text style={styles.checkbox}>{notifUmDia ? "☑" : "☐"}</Text>
                <Text>1 dia antes</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.notifRow}>
              <TouchableOpacity style={styles.checkboxRow} onPress={() => setNotifTresDias(!notifTresDias)}>
                <Text style={styles.checkbox}>{notifTresDias ? "☑" : "☐"}</Text>
                <Text>3 dias antes</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.checkboxRow} onPress={() => setNotifSeteDias(!notifSeteDias)}>
                <Text style={styles.checkbox}>{notifSeteDias ? "☑" : "☐"}</Text>
                <Text>7 dias antes</Text>
              </TouchableOpacity>
            </View>
          </>
        )}

        { tipo === 'ciclo' && (
          <>
            <View style={styles.notifRow}>
              <TouchableOpacity style={styles.checkboxRow} onPress={() => setNotifHoje(!notifHoje)}>
                <Text style={styles.checkbox}>{notifHoje ? "☑" : "☐"}</Text>
                <Text>No dia</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.checkboxRow} onPress={() => setNotifUmDia(!notifUmDia)}>
                <Text style={styles.checkbox}>{notifUmDia ? "☑" : "☐"}</Text>
                <Text>1 dias antes</Text>
              </TouchableOpacity>
            </View>
            
            <View style={styles.notifRow}>
              <TouchableOpacity style={styles.checkboxRow} onPress={() => setNotifTresDias(!notifTresDias)}>
                <Text style={styles.checkbox}>{notifTresDias ? "☑" : "☐"}</Text>
                <Text>3 dias antes</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.checkboxRow} onPress={() => setNotifSeteDias(!notifSeteDias)}>
                <Text style={styles.checkbox}>{notifSeteDias ? "☑" : "☐"}</Text>
                <Text>7 dias antes</Text>
              </TouchableOpacity>
            </View>
          </>
        )}

        {/* TIPO E ÍCONE */}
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
                <Picker.Item label="🔄 Ciclo" value="ciclo" />
              </Picker>
            </View>
          </View>

          {/* ÍCONE PERSONALIZADO */}
          <View style={[styles.half, { width: "35%" }, ]}>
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

        {/* Apelido discreto - só aparece para ciclo */}
        {tipo === "ciclo" && (
          <>
            <Text style={styles.label}>Apelido discreto (opcional):</Text>
            <TextInput
              placeholder="Ex: Lua, Flow, Status"
              style={styles.input}
              value={apelido}
              onChangeText={setApelido}
            />
          </>
        )}

        {/* DATA NORMAL */}
        { tipo !== "financiamento" && tipo !== "conta_mensal" &&  tipo !== "ciclo" &&(
          <>
            <Text style={styles.label}>
              Data: {errors.data ? <Text style={{ color: 'red' }}>*</Text> : null}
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
              Data Inicial: {errors.dataInicio ? <Text style={{ color: 'red' }}>*</Text> : null}
            </Text>
            <TouchableOpacity
              style={styles.input}
              onPress={() => setPickerMode("inicio")}
            >
              <Text>{dataInicio.toLocaleDateString("pt-BR")}</Text>
            </TouchableOpacity>          

            <Text style={styles.label}>
              Data Final: {errors.dataFinal ? <Text style={{ color: 'red' }}>*</Text> : null}
            </Text>
            <TouchableOpacity
              style={styles.input}
              onPress={() => setPickerMode("final")}
            >
              <Text>{dataFinal.toLocaleDateString("pt-BR")}</Text>
            </TouchableOpacity> 

            <Text style={styles.label}>
              Valor da parcela: {errors.valor ? <Text style={{ color: 'red' }}>*</Text> : null}
            </Text>
            <TextInput
              placeholder="Digite o valor da parcela..."
              style={styles.input}
              keyboardType="numeric"
              value={valor}
              onChangeText={setValor}
            />         
          </>
        )}

        {/* CICLO */}
        {tipo === "ciclo" && (
          <>
            <Text style={styles.label}>
              Data da última ocorrência: {errors.dataUltimaOcorrencia && <Text style={{ color: 'red' }}>*</Text>}
            </Text>
            <TouchableOpacity style={styles.input} onPress={() => setPickerMode("inicio")}>
              <Text>{dataInicio.toLocaleDateString("pt-BR")}</Text>
            </TouchableOpacity>

            <Text style={styles.label}>
              Duração média do ciclo (dias): {errors.duracaoCiclo && <Text style={{ color: 'red' }}>*</Text>}
            </Text>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              value={duracaoCiclo ? String(duracaoCiclo) : ""}
              onChangeText={(text) => {
                const num = parseInt(text, 10);
                setDuracaoCiclo(isNaN(num) ? "" : num);
              }}
              placeholder="Ex: 28"
            />

            <Text style={styles.label}>
              Duração média do período (dias): {errors.duracaoPeriodo && <Text style={{ color: 'red' }}>*</Text>}
            </Text>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              value={duracaoPeriodo ? String(duracaoPeriodo) : ""}
              onChangeText={(text) => {
                const num = parseInt(text, 10);
                setDuracaoPeriodo(isNaN(num) ? "" : num);
              }}
              placeholder="Ex: 5"
            />
          </>
        )}

        {/* CONTA MENSAL */}
        {tipo === "conta_mensal" && (
          <>
            <Text style={styles.label}>
              Valor estimado:  {errors.valor ? <Text style={{ color: 'red' }}>*</Text> : null}
            </Text>
            <TextInput
              placeholder="Digite o valor estimado..."
              style={styles.input}
              keyboardType="numeric"
              value={valor}
              onChangeText={setValor}
            />          

            <Text style={styles.label}>
              Dia do vencimento: {errors.diaVencimento ? <Text style={{ color: 'red' }}>*</Text> : null}
            </Text>
            <TextInput
              placeholder="Ex: 10"
              style={styles.input}
              keyboardType="numeric"
              value={diaVencimento}
              onChangeText={setDiaVencimento}
            />          
          </>
        )}

        {/* OBSERVAÇÕES */}
        <Text style={styles.label}>Observações (opcional):</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          value={observacoes}
          onChangeText={setObservacoes}
          placeholder="..."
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

        <TouchableOpacity 
          style={[styles.button, isSaving && { opacity: 0.5 }]} 
          onPress={handleSave}
          disabled={isSaving}
        >
          <Text style={styles.buttonText}>
            {isSaving ? "Salvando..." : "Salvar"}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,    
    backgroundColor: '#e8e9eb',    
  },
  formulario: {
    paddingHorizontal: 16,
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
    marginTop: 15,    
  },
  input: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 8,
    padding: 12,
    marginBottom: 15,
    fontSize: 16,
    backgroundColor: '#ffffff', 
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
    backgroundColor: "#fff",
    borderRadius: 8
  },
  pickerBoxIcone: {
    borderWidth: 1,
    borderColor: "#ccc",
    height: 50,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 100,
    backgroundColor: "#fff"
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
  notifRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  checkboxRow: {
    flexDirection: "row",
    alignItems: "center",
    width: "48%",
  },
  checkbox: {
    fontSize: 18,
    marginRight: 8,
  },
});