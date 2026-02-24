import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useContext, useState } from 'react';
import { useNavigation } from "@react-navigation/native";
import { EventosContext, Evento } from '../../context/EventosContext';
import EventoModal from "../components/EventoModal";
import { diasAteProximaData, diasAteProximoVencimento } from '../../helpers/dateUtils';
import FloatingButton from '../components/FloatingButton';

export default function Home() {
  const { eventos, excluirEvento } = useContext(EventosContext);

  const [modalVisivel, setModalVisivel] = useState(false);
  const [eventoSelecionado, setEventoSelecionado] = useState<Evento | null>(null);

  const [mostrarTodosEventos, setMostrarTodosEventos] = useState(false);
  const [mostrarTodosFinanciamentos, setMostrarTodosFinanciamentos] = useState(false);
  const [mostrarTodasContas, setMostrarTodasContas] = useState(false);

  const navigation = useNavigation<any>();

  const getDiasAte = (evento: Evento): number => {
    // Primeiro, calcula os dias normais
    let dias = 9999;

    if (evento.tipo === 'conta_mensal' && evento.diaVencimento) {
      dias = diasAteProximoVencimento(Number(evento.diaVencimento)) || 9999;
    } else if (evento.tipo === 'financiamento' && evento.dataInicio) {
      const dia = new Date(evento.dataInicio).getDate();
      dias = diasAteProximoVencimento(dia) || 9999;
    } else if (evento.data) {
      dias = diasAteProximaData(evento.data) || 9999;
    }

    // DETECÇÃO FORÇADA de HOJE: compara data com hoje (ignora horas)
    let isHoje = false;
    if (evento.data) {
      const hoje = new Date();
      hoje.setHours(0, 0, 0, 0);

      const dataEvento = new Date(evento.data);
      dataEvento.setHours(0, 0, 0, 0);

      isHoje = dataEvento.getTime() === hoje.getTime();
    }

    // Se for HOJE, retorna número negativo GIGANTE pra subir pro topo
    if (isHoje) {
      return -999999999;  // isso é impossível de ser superado por qualquer outro número positivo
    }

    return dias;
  };

  const eventosSimples = eventos.filter(
    e => e.tipo === 'aniversario' || e.tipo === 'casamento' || e.tipo === 'outro'
  );

  const financiamentos = eventos.filter(e => e.tipo === 'financiamento');

  const contasMensais = eventos.filter(e => e.tipo === 'conta_mensal');

  // Ordenação EXTREMA: CASAMENTO 1º, HOJE (0 dias) FORÇADO pra 2º
  const eventosSimplesOrdenados = [...eventosSimples].sort((a, b) => {
    // Casamento sempre primeiro
    if (a.tipo === 'casamento') return -1;
    if (b.tipo === 'casamento') return 1;

    // O resto ordena normal (hoje já vem antes porque retorna negativo na função)
    return getDiasAte(a) - getDiasAte(b);
  });

  const financiamentosOrdenados = [...financiamentos].sort(
    (a, b) => getDiasAte(a) - getDiasAte(b)
  );

  const contasMensaisOrdenados = [...contasMensais].sort(
    (a, b) => getDiasAte(a) - getDiasAte(b)
  );

  const getColor = (tipo: string) => {
    switch (tipo) {
      case 'aniversario': return '#ADD8E6';
      case 'casamento': return '#FFB6C1';
      case 'financiamento': return '#98FB98';
      case 'conta_mensal': return '#FFFF99';
      default: return '#D3D3D3';
    }
  };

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
    
    } else if (item.tipo === 'financiamento' && item.dataInicio) {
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
    } else if (item.tipo === 'conta_mensal' && item.diaVencimento) {
      const dias = diasAteProximoVencimento(Number(item.diaVencimento));
      if (dias === 0) {
        subtitle = "🔴 Vence HOJE";
      } else if (dias === 1) {
        subtitle = "🟠 Vence amanhã";
      } else if (dias !== null) {
        subtitle = `Vence em ${dias} dias`;
      }
    }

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
            "📌"}
        </Text>

        <View style={styles.cardContent}>
          <Text style={styles.cardTitle}>{item.nome}</Text>
          {!!subtitle && (
            <Text style={styles.cardSubtitle}>{subtitle}</Text>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <Text style={styles.header}>📅Datas Importantes</Text>

      <ScrollView style={styles.scroll}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            Eventos ({eventosSimplesOrdenados.length})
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

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            Financiamentos ({financiamentosOrdenados.length})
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

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            Contas Mensais ({contasMensaisOrdenados.length})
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
    backgroundColor: '#f8f8f8',
    marginTop: 10,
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
  marginTop: 20,
  marginBottom: 10,
},
  verMaisText: {
    color: "#007AFF",
    fontWeight: "600",
  },
});