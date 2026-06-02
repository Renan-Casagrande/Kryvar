import { useContext, useMemo, useState } from 'react';
import { View, Text, StyleSheet, Alert, Modal, TouchableOpacity, FlatList, TouchableWithoutFeedback } from 'react-native';
import { CalendarList } from 'react-native-calendars';
import { useNavigation } from '@react-navigation/native';
import { EventosContext, Evento } from '../../context/EventosContext';
import EventoModal from '../components/EventoModal';
import FloatingButton from '../components/FloatingButton';
import AppHeader from "../components/AppHeader";

export default function CalendarView() {
  const { eventos, excluirEvento } = useContext(EventosContext);
  const navigation = useNavigation<any>();

  const [modalVisivel, setModalVisivel] = useState(false);
  const [eventoSelecionado, setEventoSelecionado] = useState<Evento | null>(null);
  const [modalListaVisivel, setModalListaVisivel] = useState(false);
  const [eventosDoDiaSelecionado, setEventosDoDiaSelecionado] = useState<Evento[]>([]);
  const [filtroTipo, setFiltroTipo] = useState("todos");

  // Função para determinar a cor com base no tipo do evento
  const getColor = (tipo: string) => {
    switch (tipo) {
      case 'aniversario': return '#ADD8E6';
      case 'casamento': return '#FFB6C1';
      case 'financiamento': return '#98FB98';
      case 'conta_mensal': return '#FFFF99';
      case 'ciclo': return '#FF8FA3';
      default: return '#D3D3D3';
    }
  };

  // Função para escurecer a cor (para os dots)
  const darkenColor = (color: string) => {
    const num = parseInt(color.replace("#", ""), 16);
    let r = Math.max(0, (num >> 16) - 40);
    let g = Math.max(0, ((num >> 8) & 0x00ff) - 40);
    let b = Math.max(0, (num & 0x0000ff) - 40);
    return `rgb(${r},${g},${b})`;
  };

  // Função para formatar o tipo do evento para exibição
  const formatarTipo = (tipo: string): string => {
    const mapa: Record<string, string> = {
      aniversario: "Aniversário",
      casamento: "Casamento",
      financiamento: "Financiamento",
      conta_mensal: "Conta Mensal",
      outro: "Outro",
      ciclo: "Ciclo",
    };
    return mapa[tipo] || tipo;
  };

  const eventosFiltrados = filtroTipo === "todos"
    ? eventos
    : eventos.filter(e => e.tipo === filtroTipo);

  const getDatesForEvento = (evento: Evento): string[] => {
    const dates: string[] = [];
    const hoje = new Date();

    const formatDate = (date: Date) => {
      const y = date.getFullYear();
      const m = String(date.getMonth() + 1).padStart(2,'0');
      const d = String(date.getDate()).padStart(2,'0');
      return `${y}-${m}-${d}`;
    };

    // Evento com data fixa
    if (evento.data) {
      const d = new Date(evento.data);
      if (!isNaN(d.getTime())) dates.push(formatDate(d));
    }

    // Conta mensal - ajusta para último dia do mês se necessário
    if (evento.tipo === 'conta_mensal' && evento.diaVencimento) {
      const diaDesejado = Number(evento.diaVencimento);
      if (isNaN(diaDesejado) || diaDesejado < 1 || diaDesejado > 31) return dates; // não return vazio, continua

      for (let i = 0; i <= 12; i++) {
        const mesOffset = hoje.getMonth() + i;
        const ano = hoje.getFullYear() + Math.floor(mesOffset / 12);
        const mes = mesOffset % 12;

        let dataVenc = new Date(ano, mes, diaDesejado);

        // Se o dia não existe (ex: 31 em fevereiro), ajusta para último dia
        if (dataVenc.getDate() !== diaDesejado) {
          dataVenc = new Date(ano, mes + 1, 0); // último dia do mês
        }
        
        dates.push(formatDate(dataVenc));
      }
    }

    // Financiamento - ajusta dia para último do mês se necessário
    if (evento.tipo === 'financiamento' && evento.dataInicio && evento.dataFinal) {
      const inicio = new Date(evento.dataInicio);
      const final = new Date(evento.dataFinal);
      const diaDesejado = inicio.getDate();

      let atual = new Date(inicio);

      while (atual <= final) {

        let data = new Date(atual.getFullYear(), atual.getMonth(), diaDesejado);

        if (data.getDate() !== diaDesejado) {
          data = new Date(atual.getFullYear(), atual.getMonth() + 1, 0);
        }

        dates.push(formatDate(data));

        atual.setMonth(atual.getMonth() + 1);
      }
    }

    // Ciclo (mantido como estava, sem ajuste de dia pois é período)
    if (evento.tipo === 'ciclo' && evento.dataUltimaOcorrencia && evento.duracaoCiclo) {

      const base = new Date(evento.dataUltimaOcorrencia);

      let atual = new Date(
        base.getFullYear(),
        base.getMonth(),
        base.getDate(),
        9, 0, 0, 0 // 🔥 força horário fixo
      );

      while (atual.getFullYear() <= hoje.getFullYear() + 1) {

        dates.push(formatDate(new Date(atual)));

        // 🔥 incremento CORRETO
        atual.setDate(atual.getDate() + evento.duracaoCiclo);
      }
    }

    return dates;
  };

  // Gera as marcações para o calendário
  const markedDates = useMemo(() => {
    const marks: Record<string, any> = {};
    const eventsByDate: Record<string, Evento[]> = {};

    // Primeiro, agrupamos os eventos por data
    eventosFiltrados.forEach(evento => {
      const dates = getDatesForEvento(evento);
      dates.forEach(dateStr => {
        if (!eventsByDate[dateStr]) eventsByDate[dateStr] = [];
        eventsByDate[dateStr].push(evento);
      });
    });

    // Agora, para cada data, definimos a marcação com base nos eventos daquele dia
    Object.entries(eventsByDate).forEach(([date, evs]) => {
      if (evs.length === 0) return;

      const colors = evs.map(e => getColor(e.tipo));
      const mainColor = colors[0];

      const hasCiclo = evs.some(e => e.tipo === 'ciclo');
      const isOnlyCiclo = evs.every(e => e.tipo === 'ciclo');

      // Se tiver ciclo, o fundo é transparente e tem borda. Se for só ciclo, sem dots.
      marks[date] = {
        selected: true,
        selectedColor: isOnlyCiclo ? 'transparent' : mainColor, // sem fundo se só ciclo
        customStyles: hasCiclo ? {
          container: {
            borderWidth: 3,           // grossura da borda
            borderColor: '#e7b7b4',   // rosa médio discreto (mude se quiser)            
            borderRadius: 20,         // círculo
          },
          text: {
            color: '#000',
          },
        } : undefined,
        dots: isOnlyCiclo ? [] : colors.slice(0, 5).map((c, idx) => ({
          key: `${date}-${idx}`,
          color: darkenColor(c),
        })),
      };
    });

    return marks;
  }, [eventosFiltrados]);

  // Função para lidar com o clique em um dia do calendário
  const onDayPress = (day: { dateString: string }) => {
    const eventosDoDia: Evento[] = [];

    eventosFiltrados.forEach(e => {
      const dates = getDatesForEvento(e);
      if (dates.includes(day.dateString)) {
        eventosDoDia.push(e);
      }
    });

    // Debug (remova depois)
    console.log(`Dia: ${day.dateString} | Eventos: ${eventosDoDia.length}`);
    if (eventosDoDia.length > 0) {
      console.log(eventosDoDia.map(e => `${e.tipo} - ${e.nome || 'sem nome'}`).join(', '));
    }

    // Se tiver um evento, abre o modal. Se tiver mais de um, mostra a lista.
    if (eventosDoDia.length === 1) {
      setEventoSelecionado(eventosDoDia[0]);
      setModalVisivel(true);
    } else if (eventosDoDia.length > 1) {
      setEventosDoDiaSelecionado(eventosDoDia);
      setModalListaVisivel(true);
    }
  };

  return (
    // Container principal
    <View style={styles.container}>
      <AppHeader title="📅 Calendário" />

      {/* Filtros de tipo de evento */}
      <View style={styles.filtroContainer}>
        {["todos", "aniversario", "casamento", "outro", "financiamento", "conta_mensal", "ciclo"].map(tipo => (
          <TouchableOpacity
            key={tipo}
            style={[
              styles.filtroBotao,
              filtroTipo === tipo && styles.filtroBotaoAtivo
            ]}
            onPress={() => setFiltroTipo(tipo)}
          >
            {/* Texto do filtro, com cor baseada no estado ativo */}
            <Text style={{
              fontSize: 12,
              color: filtroTipo === tipo ? "#e8e9eb" : "#333"
            }}>
              {tipo === "todos" ? "Todos" : formatarTipo(tipo)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Componente de calendário, com marcações personalizadas e suporte a múltiplos eventos por dia */}
      <CalendarList
        style={{ backgroundColor: '#e8e9eb' }}
        pastScrollRange={12}
        futureScrollRange={12}
        scrollEnabled={true}
        showScrollIndicator={true}
        markingType="multi-dot"
        markedDates={markedDates}
        onDayPress={onDayPress}
        theme={{
          backgroundColor: '#e8e9eb',
          calendarBackground: '#e8e9eb',
          textSectionTitleColor: '#b6c1cd',
          selectedDayTextColor: '#000',
          todayTextColor: '#00adf5',
          dayTextColor: '#2d4150',
          textDisabledColor: '#d9e1e8',
          arrowColor: '#00adf5',
          monthTextColor: '#2d4150',
          indicatorColor: '#00adf5',
        }}
        
        // Customização completa do componente de dia para suportar múltiplos eventos e estilos
        dayComponent={({ date, state, marking }) => {
          if (!date) return null;

          const [year, month, dayNum] = date.dateString.split("-").map(Number);
          const dayDate = new Date(year, month - 1, dayNum);
          const isSunday = dayDate.getDay() === 0;

          const dots = marking?.dots || [];
          const customStyle = marking?.customStyles?.container || {}; // pega a borda do markedDates

          return (
            // Container do dia, com padding menor para a borda caber melhor
            <TouchableOpacity
              onPress={() => onDayPress(date)}
              style={{ alignItems: "center", justifyContent: "center", padding: 4 }} // padding menor pra borda caber melhor
            >
              <View
                style={{
                  ...customStyle, // aplica borda aqui primeiro
                  backgroundColor: marking?.selectedColor ?? "transparent",
                  borderRadius: 999, // círculo perfeito (999 pra ficar 100% redondo)
                  width: 36,        // tamanho fixo pro círculo ficar igual
                  height: 36,
                  justifyContent: "center",
                  alignItems: "center",
                }}
              >
                {/* Número do dia, com cor baseada no estado e se é domingo */}
                <Text
                  style={{
                    color: state === "disabled"
                      ? "#d9e1e8"
                      : isSunday
                      ? "red"
                      : "#2d4150",
                    fontWeight: marking?.selected ? "bold" : "normal",
                  }}
                >
                  {date.day}
                </Text>
              </View>

              {/* Dots personalizados abaixo do número do dia */}
              {dots.length > 0 && (
                <View style={{ flexDirection: "row", marginTop: 4, justifyContent: "center", alignItems: "center" }}>
                  {dots.slice(0, 5).map((dot: any) => (
                    <View
                      key={dot.key}
                      style={{
                        width: 5,
                        height: 5,
                        borderRadius: 2.5,
                        backgroundColor: dot.color,
                        marginHorizontal: 1.5, // mais espaço entre dots
                      }}
                    />
                  ))}
                  {dots.length > 5 && (
                    <Text style={{ fontSize: 9, color: '#555', marginLeft: 3 }}>
                      +{dots.length - 5}
                    </Text>
                  )}
                </View>
              )}
            </TouchableOpacity>
          );
        }}
      />

      {/* Modal para lista de eventos do dia */}
      <Modal
        visible={modalListaVisivel}
        transparent
        animationType="fade"
        onRequestClose={() => setModalListaVisivel(false)}
      >
        <TouchableWithoutFeedback onPress={() => setModalListaVisivel(false)}>
          <View style={styles.overlay}>
            <TouchableWithoutFeedback>
              <View style={styles.modalLista}>
                <TouchableOpacity
                  style={styles.botaoFechar}
                  onPress={() => setModalListaVisivel(false)}
                >
                  <Text style={styles.closeText}>✕</Text>
                </TouchableOpacity>

                <Text style={styles.tituloLista}>Selecione um evento</Text>

                {/* Lista de eventos do dia, com ícones e tipos formatados */}
                <FlatList
                  data={eventosDoDiaSelecionado}
                  keyExtractor={(item) => item.id.toString()}
                  renderItem={({ item }) => (
                    <TouchableOpacity
                      style={styles.itemEvento}
                      onPress={() => {
                        setModalListaVisivel(false);
                        setEventoSelecionado(item);
                        setModalVisivel(true);
                      }}
                    >
                      {/* Ícone baseado no tipo do evento, ou emoji personalizado se tiver */}
                      <View style={{ flexDirection: "row", alignItems: "center" }}>
                        <Text style={{ fontSize: 22, marginRight: 10 }}>
                          {item.icone ||
                            (item.tipo === "aniversario" && "🎂") ||
                            (item.tipo === "casamento" && "💍") ||
                            (item.tipo === "financiamento" && "🏦") ||
                            (item.tipo === "conta_mensal" && "🧾") ||
                            (item.tipo === "ciclo" && "🔄") ||
                            "📌"}
                        </Text>
                        <View>
                          <Text style={{ fontWeight: 'bold' }}>{item.tipo === "ciclo" && item.apelido ? item.apelido : item.nome}</Text>
                          <Text style={{ fontSize: 12, color: "#555" }}>
                            {formatarTipo(item.tipo)}
                          </Text>
                        </View>
                      </View>
                    </TouchableOpacity>
                  )}
                />
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
      
      {/* Modal para detalhes do evento selecionado */}
      <EventoModal
        visible={modalVisivel}
        evento={eventoSelecionado}
        onClose={() => setModalVisivel(false)}
        onEdit={(evento) => {
          setModalVisivel(false);
          navigation.navigate("(tabs)", { screen: "add", params: { evento } });
        }}
        onDelete={(evento) => {
          if (evento) {
            excluirEvento(evento);
            Alert.alert("Excluído", "Evento apagado com sucesso.", [{ text: "OK" }]);
          }
          setModalVisivel(false);
        }}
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
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalLista: {
    width: "85%",
    maxHeight: "70%",
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 20,
  },
  botaoFechar: {
    position: "absolute",
    top: 10,
    right: 10,
    zIndex: 10,
  },
  tituloLista: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 15,
    textAlign: "center",
  },
  itemEvento: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#b42727",
  },
  filtroContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    marginBottom: 10,
    paddingHorizontal: 16,
    marginTop: 10,
    gap: 6,
  },
  filtroBotao: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: "#ffffff",
    borderRadius: 20,
  },
  filtroBotaoAtivo: {
    backgroundColor: "#007AFF",
  },
  closeText: {
    fontSize: 22,
    fontWeight: "600",
    color: "#333",
  },
});