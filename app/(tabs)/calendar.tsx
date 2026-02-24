import React, { useContext, useMemo, useState, useEffect } from 'react';
import { View, Text, StyleSheet, Alert, Modal, TouchableOpacity, FlatList, TouchableWithoutFeedback, ScrollView } from 'react-native';
import { CalendarList } from 'react-native-calendars';
import { useNavigation } from '@react-navigation/native';
import { EventosContext, Evento } from '../../context/EventosContext';
import EventoModal from '../components/EventoModal';
import FloatingButton from '../components/FloatingButton';

export default function CalendarView() {
  const { eventos, excluirEvento } = useContext(EventosContext);
  const navigation = useNavigation<any>();

  const [modalVisivel, setModalVisivel] = useState(false);
  const [eventoSelecionado, setEventoSelecionado] = useState<Evento | null>(null);
  const [key, setKey] = useState(0);

  const [modalListaVisivel, setModalListaVisivel] = useState(false);
  const [eventosDoDiaSelecionado, setEventosDoDiaSelecionado] = useState<Evento[]>([]);

  const [filtroTipo, setFiltroTipo] = useState("todos");

  useEffect(() => {
    setKey(prev => prev + 1);
  }, [eventos]);

  const getColor = (tipo: string) => {
    switch (tipo) {
      case 'aniversario': return '#ADD8E6';
      case 'casamento': return '#FFB6C1';
      case 'financiamento': return '#98FB98';
      case 'conta_mensal': return '#FFFF99';
      default: return '#D3D3D3';
    }
  };

  const darkenColor = (color: string) => {
    const num = parseInt(color.replace("#", ""), 16);
    let r = (num >> 16) - 40;
    let g = ((num >> 8) & 0x00ff) - 40;
    let b = (num & 0x0000ff) - 40;

    r = r < 0 ? 0 : r;
    g = g < 0 ? 0 : g;
    b = b < 0 ? 0 : b;

    return `rgb(${r},${g},${b})`;
  };

  const eventosFiltrados =
  filtroTipo === "todos"
    ? eventos
    : eventos.filter(e => e.tipo === filtroTipo);
    
  const markedDates = useMemo(() => {
    const marks: { [key: string]: any } = {};
    const colorsByDate: { [key: string]: string[] } = {};

    const addDate = (dateString: string, color: string) => {
      if (!colorsByDate[dateString]) {
        colorsByDate[dateString] = [];
      }
      colorsByDate[dateString].push(color);
    };

    eventosFiltrados.forEach((evento) => {
      const color = getColor(evento.tipo);

      // Evento normal
      if (evento.data) {
        const date = new Date(evento.data);
        if (!isNaN(date.getTime())) {
          const dateString = date.toISOString().split('T')[0];
          addDate(dateString, color);
        }
      }

      // Conta mensal
      if (evento.tipo === 'conta_mensal' && evento.diaVencimento) {
        const dia = Number(evento.diaVencimento);
        if (!isNaN(dia) && dia >= 1 && dia <= 31) {
          const hoje = new Date();
          for (let i = 0; i <= 12; i++) {
            const mes = new Date(hoje.getFullYear(), hoje.getMonth() + i, dia);
            const dateString = mes.toISOString().split('T')[0];
            addDate(dateString, color);
          }
        }
      }

      // Financiamento
      if (
        evento.tipo === 'financiamento' &&
        evento.dataInicio &&
        evento.dataFinal
      ) {
        const inicio = new Date(evento.dataInicio);
        const final = new Date(evento.dataFinal);

        if (
          !isNaN(inicio.getTime()) &&
          !isNaN(final.getTime()) &&
          final >= inicio
        ) {
          let current = new Date(inicio);

          while (current <= final) {
            const dateString = current.toISOString().split('T')[0];
            addDate(dateString, color);
            current.setMonth(current.getMonth() + 1);
          }
        }
      }
    });

    Object.keys(colorsByDate).forEach((date) => {
      const colors = colorsByDate[date];
      const backgroundColor = colors[0];

      if (colors.length === 1) {
        // Apenas fundo, sem bolinhas
        marks[date] = {
          selected: true,
          selectedColor: backgroundColor,
        };
      } else {
        // Fundo + bolinhas
        marks[date] = {
          selected: true,
          selectedColor: backgroundColor,
          dots: colors.map((c, index) => ({
            key: `${date}-${index}`,
            color: darkenColor(c),
          })),
        };
      }
    });
    return marks;
  }, [eventosFiltrados]);

  const onDayPress = (day: { dateString: string }) => {
    const [_, __, diaStr] = day.dateString.split('-');
    const diaClicado = Number(diaStr);

    const eventosDoDia = eventosFiltrados.filter((e) => {
      if (e.data) {
        const dataEvento = e.data.split('T')[0];
        if (dataEvento === day.dateString) return true;
      }

      if (e.tipo === 'conta_mensal' && e.diaVencimento) {
        const diaVenc = Number(String(e.diaVencimento).trim());
        if (!isNaN(diaVenc) && diaVenc === diaClicado) return true;
      }

      if (e.tipo === 'financiamento' && e.dataInicio) {
        const dataInicioLimpa = e.dataInicio.split('T')[0];
        const [___, ____, diaInicioStr] = dataInicioLimpa.split('-');
        const diaInicio = Number(diaInicioStr);
        if (!isNaN(diaInicio) && diaInicio === diaClicado) return true;
      }

      return false;
    });

    if (eventosDoDia.length === 1) {
      // Só um → abre direto
      setEventoSelecionado(eventosDoDia[0]);
      setModalVisivel(true);
    }

    if (eventosDoDia.length > 1) {
      setEventosDoDiaSelecionado(eventosDoDia);
      setModalListaVisivel(true);
    }
  };

  return (
    <View style={styles.container} key={key}>
      <Text style={styles.title}>Calendário</Text>
      
      <View style={styles.filtroContainer}>
        {["todos", "aniversario", "casamento", "outro", "financiamento", "conta_mensal"].map(tipo => (
          <TouchableOpacity
            key={tipo}
            style={[
              styles.filtroBotao,
              filtroTipo === tipo && styles.filtroBotaoAtivo
            ]}
            onPress={() => setFiltroTipo(tipo)}
          >
            <Text style={{
              fontSize: 11,
              color: filtroTipo === tipo ? "#fff" : "#333"
            }}>
              {tipo === "todos" ? "Todos" : tipo}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <CalendarList
        pastScrollRange={12}
        futureScrollRange={12}
        scrollEnabled={true}
        showScrollIndicator={true}
        markingType="multi-dot"
        markedDates={markedDates}
        onDayPress={onDayPress}
        theme={{
          backgroundColor: '#ffffff',
          calendarBackground: '#ffffff',
          textSectionTitleColor: '#b6c1cd',
          selectedDayTextColor: '#000',
          todayTextColor: '#00adf5',
          dayTextColor: '#2d4150',
          textDisabledColor: '#d9e1e8',
          arrowColor: '#00adf5',
          monthTextColor: '#2d4150',
          indicatorColor: '#00adf5',
        }}
      />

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

                {/* Botão X */}
                <TouchableOpacity
                  style={styles.botaoFechar}
                  onPress={() => setModalListaVisivel(false)}
                >
                  <Text style={{ fontSize: 20 }}>✕</Text>
                </TouchableOpacity>

                <Text style={styles.tituloLista}>
                  Selecione um evento
                </Text>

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
                      <Text style={{ fontWeight: 'bold' }}>{item.nome}</Text>
                      <Text>{item.tipo}</Text>
                    </TouchableOpacity>
                  )}
                />

              </View>
            </TouchableWithoutFeedback>

          </View>
        </TouchableWithoutFeedback>
      </Modal>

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
    backgroundColor: '#f8f8f8',
    marginTop: 30,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 10,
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
    borderBottomColor: "#ddd",
  },
  filtroContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginBottom: 8,
    padding: 5,
  },
  filtroBotao: {
    paddingHorizontal: 6,
    paddingVertical: 4,
    backgroundColor: "#eee",
    borderRadius: 20,    
  },
  filtroBotaoAtivo: {
    backgroundColor: "#007AFF",
  },
});