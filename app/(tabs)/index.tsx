import { View, Text, StyleSheet, ScrollView, Button, TouchableOpacity, AppState, Alert, TextInput } from 'react-native';
import { useContext, useState, useEffect, useRef } from 'react';
import { useNavigation } from "@react-navigation/native";
import { EventosContext, Evento, } from '../../context/EventosContext';
import EventoModal from "../components/EventoModal";
import { diasAteProximaData, diasAteProximoVencimento } from '../../helpers/dateUtils';
import FloatingButton from '../components/FloatingButton';
import AppHeader from "../components/AppHeader";
import {
  agendar,  
  agendarDataUnica,    
  agendarVencimento,   
  agendarCiclo,
  pedirPermissaoNotificacao,
  configurarCanalNotificacao         
} from "../../helpers/notificacoes";
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from "expo-notifications";

export default function Home() {

  const { limparEventos } = useContext(EventosContext);

  useEffect(() => {
    const prepararNotificacoes = async () => {
      await pedirPermissaoNotificacao();
      await configurarCanalNotificacao();      
    };

    prepararNotificacoes();
  }, []);

  async function limparTudo() {
    try {
      await Notifications.cancelAllScheduledNotificationsAsync();
      await AsyncStorage.clear();

      limparEventos(); // 🔥 ESSENCIAL

      Alert.alert("Limpo", "Tudo apagado. Reabra o app.");
    } catch (e) {
      console.log("Erro ao limpar", e);
    }
  }

  // CONTEXT
  const { eventos, excluirEvento, editarEvento } = useContext(EventosContext); 
  
  const jaRodou = useRef(false);

  const [inicializado, setInicializado] = useState(false);  

  const isSavingRef = useRef(false);

  const [busca, setBusca] = useState("");  
    
  // ====================== REAGENDAR EVENTOS ======================
  useEffect(() => {
    const reagendar = async () => {
      console.log("🔁 Reagendando eventos...");

      await Notifications.cancelAllScheduledNotificationsAsync();
      console.log("🧹 Todas notificações canceladas");

      if (!eventos || eventos.length === 0) return;

      if (isSavingRef.current) {
        console.log("⛔ Ignorando reagendamento (acabou de salvar)");
        return;
      }

      for (const e of eventos) {
        const eventoConvertido = {
          ...e,
          data: e.data ? new Date(e.data) : undefined,
          dataUltimaOcorrencia: e.dataUltimaOcorrencia
            ? new Date(e.dataUltimaOcorrencia)
            : e.dataInicio
            ? new Date(e.dataInicio)
            : undefined,
        };

        try {
          if (e.tipo === "ciclo") {
            await agendarCiclo(eventoConvertido);

          } else if (e.tipo === "conta_mensal" || e.tipo === "financiamento") {
            if (e.diaVencimento) {
              await agendarVencimento(eventoConvertido, Number(e.diaVencimento));
            }

          } else if (e.data) {
            await agendarDataUnica(eventoConvertido);
          }

        } catch (err) {
          console.error(`Erro ao agendar ${e.nome}:`, err);
        }
      }

      console.log("✅ Reagendamento finalizado");
    };

    reagendar();
  }, [eventos]);
  
  // useEffect(() => {
  //   const subscription = AppState.addEventListener("change", async (state) => {
      
  //     // 🚫 IGNORA PRIMEIRA VEZ
  //     if (!jaRodou.current) {
  //       jaRodou.current = true;
  //       return;
  //     }

  //     if (state === "active") {
  //       console.log("🔄 App voltou - reagendando tudo");

  //       for (const e of eventos) {
  //         const eventoConvertido = {
  //           ...e,
  //           data: e.data ? new Date(e.data) : undefined,
  //           dataUltimaOcorrencia: e.dataUltimaOcorrencia
  //             ? new Date(e.dataUltimaOcorrencia)
  //             : e.dataInicio
  //             ? new Date(e.dataInicio)
  //             : undefined,
  //         };

  //         if (e.tipo === "ciclo") {
  //           await agendarCiclo(eventoConvertido);

  //         } else if (e.tipo === "conta_mensal" || e.tipo === "financiamento") {
  //           if (e.diaVencimento) {
  //             await agendarVencimento(eventoConvertido, Number(e.diaVencimento));
  //           }

  //         } else if (e.data) {
  //           await agendarDataUnica(eventoConvertido);
  //         }
  //       }
  //     }
  //   });

  //   return () => subscription.remove();
  // }, [eventos]);

  const navigation = useNavigation<any>();

  // ESTADOS (controle de interface)
  const [modalVisivel, setModalVisivel] = useState(false);
  const [eventoSelecionado, setEventoSelecionado] = useState<Evento | null>(null);

  const [mostrarTodosEventos, setMostrarTodosEventos] = useState(false);
  const [mostrarTodosFinanciamentos, setMostrarTodosFinanciamentos] = useState(false);
  const [mostrarTodasContas, setMostrarTodasContas] = useState(false);

  const getSaudacao = () => {
    const hora = new Date().getHours();

    if (hora < 12) return "☀️ Bom dia";
    if (hora < 18) return "🌤 Boa tarde";
    return "🌙 Boa noite";
  };

  // FUNÇÃO: Calcula dias restantes (usada na ordenação)
  const getDiasAte = (evento: Evento): number => {
    let dias = 9999;

    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);

    // CONTA MENSAL
    if (evento.tipo === 'conta_mensal' && evento.diaVencimento) {
      dias = diasAteProximoVencimento(Number(evento.diaVencimento)) ?? 9999;

      if (Number(evento.diaVencimento) === hoje.getDate()) {
        return -999999; // força HOJE pro topo
      }
    }

    // FINANCIAMENTO
    else if (evento.tipo === 'financiamento' && evento.dataInicio) {
      const dia = new Date(evento.dataInicio).getDate();
      dias = diasAteProximoVencimento(dia) ?? 9999;

      if (dia === hoje.getDate()) {
        return -999999;
      }
    }

    // CICLO
    else if (evento.tipo === 'ciclo' && evento.dataUltimaOcorrencia) {
      const dias = diasAteProximaData(evento.dataUltimaOcorrencia);
      return dias ?? 9999;
    }

    // EVENTOS SIMPLES
    else if (evento.data) {
      const dataEvento = new Date(evento.data);
      dataEvento.setHours(0, 0, 0, 0);

      dias = diasAteProximaData(evento.data) ?? 9999;

      if (dataEvento.getTime() === hoje.getTime()) {
        return -999999;
      }
    }

    return dias;
  };

  // FILTROS POR TIPO
  const eventosSimples = eventos.filter(
    e => e.tipo === 'aniversario' || e.tipo === 'casamento' || e.tipo === 'outro' || e.tipo === "ciclo"
  );

  const prioridadeTipo = (tipo: string) => {
    switch (tipo) {
      case 'casamento': return 0;
      case 'ciclo': return 1;
      case 'aniversario': return 2;
      case 'outro': return 3;
      default: return 4;
    }
  };

  const financiamentos = eventos.filter(e => e.tipo === 'financiamento');
  const contasMensais = eventos.filter(e => e.tipo === 'conta_mensal');

  const filtrarEventos = (lista: Evento[]) => {
    if (!busca.trim()) return lista;

    const buscaLower = busca.toLowerCase();

    return lista.filter(e =>
      (e.nome && e.nome.toLowerCase().includes(buscaLower)) ||
      (e.apelido && e.apelido.toLowerCase().includes(buscaLower))
    );
  };

  // Ordenação 
  const eventosSimplesOrdenados = filtrarEventos(
    [...eventosSimples].sort((a, b) => {
      const prioridadeDiff = prioridadeTipo(a.tipo) - prioridadeTipo(b.tipo);
      if (prioridadeDiff !== 0) return prioridadeDiff;
      return getDiasAte(a) - getDiasAte(b);
    })
  );

  const financiamentosOrdenados = filtrarEventos(
    [...financiamentos].sort((a, b) => getDiasAte(a) - getDiasAte(b))
  );

  const contasMensaisOrdenados = filtrarEventos(
    [...contasMensais].sort((a, b) => getDiasAte(a) - getDiasAte(b))
  );

  // ================= RESUMO DO MÊS (CORRIGIDO) =================
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);

  const mesAtual = hoje.getMonth();
  const anoAtual = hoje.getFullYear();

  // Função auxiliar: verifica se o vencimento ainda vai acontecer neste mês
  const estaNoMesAtual = (diaDoMes: number): boolean => {
    const dataVencimento = new Date(anoAtual, mesAtual, diaDoMes);
    dataVencimento.setHours(0, 0, 0, 0);

    // Se a data já passou, o vencimento real é no próximo mês
    return dataVencimento >= hoje;
  };

  // Eventos fixos (aniversário, casamento, outro) que acontecem neste mês
  const eventosEsteMes = eventos.filter((evento) => {
    if (!evento?.tipo) return false;

    if (['aniversario', 'casamento', 'outro'].includes(evento.tipo) && evento.data) {
      const dataEvento = new Date(evento.data);
      return (
        dataEvento.getMonth() === mesAtual &&
        dataEvento.getFullYear() === anoAtual
      );
    }

    // Ciclos sempre aparecem no resumo (são recorrentes)
    if (evento.tipo === 'ciclo') {
      return true;
    }

    return false;
  });

  // Contas Mensais que ainda vão vencer neste mês
  const contasEsteMes = contasMensais.filter((evento) =>
    evento.diaVencimento && estaNoMesAtual(Number(evento.diaVencimento))
  ).length;

  // Financiamentos que ainda vão vencer neste mês
  const financiamentosAtivos = financiamentos.filter((evento) =>
    evento.dataInicio && estaNoMesAtual(new Date(evento.dataInicio).getDate())
  ).length;

  // FUNÇÃO: Cor do card por tipo
  const getColor = (tipo: string) => {
    switch (tipo) {
      case 'aniversario': return '#ADD8E6';
      case 'casamento': return '#FFB6C1';
      case 'financiamento': return '#98FB98';
      case 'conta_mensal': return '#FFFF99';
      case 'ciclo': return '#faeceb';
      default: return '#D3D3D3';
    }
  };

  // FUNÇÃO: Renderiza um card
  const renderCard = (item: Evento) => {
    let subtitle = '';

    if (['aniversario', 'casamento', 'outro'].includes(item.tipo)) {
      if (item.data) {
        const dias = diasAteProximaData(item.data);

        if (dias === 0) {
          subtitle = "🔥 É HOJE";
        } else if (dias === 1) {
          subtitle = "⏰ É amanhã";
        } else if (dias !== null) {
          subtitle = `Faltam ${dias} dias`;
        }
      } else {
        subtitle = 'Sem data';
      }     
    } 
    
    // Ciclo
    else if (item.tipo === 'ciclo' && item.dataUltimaOcorrencia && item.duracaoCiclo) {
      const hoje = new Date();
      hoje.setHours(0,0,0,0);

      const dataUltima = new Date(item.dataUltimaOcorrencia);
      dataUltima.setHours(0,0,0,0);

      const diffDias = Math.floor(
        (hoje.getTime() - dataUltima.getTime()) / (1000 * 60 * 60 * 24)
      );

      let diasParaProximo = 0;

      if (diffDias < 0) {
        // se a data ainda é futura
        diasParaProximo = Math.abs(diffDias);
      } else {
        const resto = diffDias % item.duracaoCiclo;
        diasParaProximo = resto === 0 ? 0 : item.duracaoCiclo - resto;
      }

      if (diasParaProximo === 0) subtitle = "🔥 Começa HOJE";
      else if (diasParaProximo === 1) subtitle = "⏰ Começa amanhã";
      else subtitle = `Próximo em ${diasParaProximo} dias`;
    }

    // Financiamento 
    else if (item.tipo === 'financiamento' && item.dataInicio) {
      const diaVencimento = new Date(item.dataInicio).getDate();
      const dias = diasAteProximoVencimento(diaVencimento);

      if (dias === 0) {
        subtitle = "🔴 Vence HOJE";
      } else if (dias === 1) {
        subtitle = "🟠 Vence amanhã";
      } else if (dias !== null) {
        subtitle = `Vence em ${dias} dias`;
      } else {
        subtitle = "Financiamento ativo";
      }
    } 
    // Conta mensal
    else if (item.tipo === 'conta_mensal' && item.diaVencimento) {
      const dias = diasAteProximoVencimento(Number(item.diaVencimento));
      
      if (dias === 0) {
        subtitle = "🔴 Vence HOJE";
      } else if (dias === 1) {
        subtitle = "🟠 Vence amanhã";
      } else if (dias !== null) {
        subtitle = `Vence em ${dias} dias`;
      }
    }

    // Ícone personalizado ou emoji padrão
    return (
      <TouchableOpacity
        key={item.id}
        style={[styles.card, { backgroundColor: getColor(item.tipo) }]}
        onPress={() => {
          setEventoSelecionado(item);
          setModalVisivel(true);
        }}
      >
        <Text style={{ fontSize: 28, marginRight: 16 }}>
          {item.icone ||
            (item.tipo === "aniversario" && "🎂") ||
            (item.tipo === "casamento" && "💍") ||
            (item.tipo === "financiamento" && "🏦") ||
            (item.tipo === "conta_mensal" && "🧾") ||
            (item.tipo === "ciclo" && "🔄") ||
            "📌"}
        </Text>

        <View style={styles.cardContent}>
          <Text style={styles.cardTitle}>{item.tipo === 'ciclo' && item.apelido ? item.apelido : item.nome}</Text>
          {!!subtitle && (
            <Text style={styles.cardSubtitle}>{subtitle}</Text>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  // RENDER
  return (
    <View style={styles.container}>
      <AppHeader
        icon={require("../../assets/images/logoCinzaIcon.png")}
        title=" Kryvar"
      />   

      <ScrollView style={styles.scroll}>       

        <View style={styles.resumoCard}>

          <Text style={styles.saudacao}>
            {getSaudacao()}
          </Text>
          <Text style={styles.resumoTitulo}>📊 Resumo do mês</Text>

          <View style={styles.resumoLinha}>
    
            <Text style={styles.resumoItem}>
              📅Eventos: {eventosEsteMes.length}
            </Text>

            <Text style={styles.resumoItem}>
              🏦Financ.: {financiamentosAtivos}
            </Text>

            <Text style={styles.resumoItem}>
              🧾Contas: {contasEsteMes}
            </Text>

          </View>

        </View>

        {/*
        <Button title="🧹 LIMPAR TUDO" onPress={limparTudo} />        
                
        <Button
          title="Ver quantas notificações estão agendadas agora"
          onPress={async () => {
            const pendentes = await Notifications.getAllScheduledNotificationsAsync();
            console.log("Notificações pendentes atuais:", pendentes.length);
            console.log("Detalhes:", JSON.stringify(pendentes, null, 2));
            Alert.alert("Pendentes", `Tem ${pendentes.length} notificações agendadas agora.`);
          }}
        />       
        */}
        
        <View style={{ padding: 10 }}>
          <TextInput
            placeholder="🔍 Buscar..."
            value={busca}
            onChangeText={setBusca}
            style={styles.inputBusca}
          />
        </View>
        
        {/* ================= EVENTOS ================= */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            📅 Eventos ({eventosSimplesOrdenados.length})
          </Text>

          {eventosSimplesOrdenados.length > 2 && (
            <TouchableOpacity onPress={() => setMostrarTodosEventos(!mostrarTodosEventos)}>
              <Text style={styles.verMaisText}>
                {mostrarTodosEventos ? "Ver menos" : "Ver mais"}
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {(mostrarTodosEventos
          ? eventosSimplesOrdenados
          : eventosSimplesOrdenados.slice(0, 2)
        ).map(renderCard)}

        {/* ================= FINANCIAMENTOS ================= */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            🏦 Financiamentos ({financiamentosOrdenados.length})
          </Text>

          {financiamentosOrdenados.length > 2 && (
            <TouchableOpacity onPress={() => setMostrarTodosFinanciamentos(!mostrarTodosFinanciamentos)}>
              <Text style={styles.verMaisText}>
                {mostrarTodosFinanciamentos ? "Ver menos" : "Ver mais"}
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {(mostrarTodosFinanciamentos
          ? financiamentosOrdenados
          : financiamentosOrdenados.slice(0, 2)
        ).map(renderCard)}

        {/* ================= CONTAS MENSAIS ================= */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            🧾 Contas Mensais ({contasMensaisOrdenados.length})
          </Text>

          {contasMensaisOrdenados.length > 2 && (
            <TouchableOpacity onPress={() => setMostrarTodasContas(!mostrarTodasContas)}>
              <Text style={styles.verMaisText}>
                {mostrarTodasContas ? "Ver menos" : "Ver mais"}
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {(mostrarTodasContas
          ? contasMensaisOrdenados
          : contasMensaisOrdenados.slice(0, 2)
        ).map(renderCard)}
        
      </ScrollView>
      
      {/* Modal de detalhes do evento */}
      <EventoModal
        visible={modalVisivel}
        evento={eventoSelecionado}
        onClose={() => setModalVisivel(false)}
        onEdit={(evento) => {
          setModalVisivel(false);
          navigation.navigate("(tabs)", { screen: "add", params: { evento } });
        }}
        onDelete={(evento) => excluirEvento(evento)}
      />

      <FloatingButton />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#e8e9eb',    
  },
  header: {
    fontSize: 28,
    fontWeight: 'bold',
    textAlign: 'center',
    paddingVertical: 20,
    backgroundColor: '#fff',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  scroll: {
    flex: 1,
    paddingHorizontal: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
  },
  card: {
    flexDirection: 'row',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    alignItems: 'center',
  },
  cardContent: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  cardSubtitle: {
    fontSize: 14,
    color: '#555',
    marginTop: 4,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 15,
    marginBottom: 10,
  },
  verMaisText: {
    color: "#007AFF",
    fontWeight: "600",
  },
  resumoCard: {
    backgroundColor: "#fff",
    marginTop: 10,
    alignItems: "center",
    alignSelf: "center",
    padding: 5,
    borderRadius: 8,  
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  resumoTitulo: {
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 5,
    borderBottomWidth: 1,
    borderBottomColor: "#b42727",
  },
  saudacao: {
    fontSize: 18,
    fontWeight: "bold",
    textAlign: "center",
  },
  resumoLinha: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 5,
    gap: 15
  },
  resumoItem: {
    fontSize: 15,    
  },
  inputBusca: {
    backgroundColor: "#fff",
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: "#ccc",
  },
});