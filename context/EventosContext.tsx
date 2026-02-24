import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useState, ReactNode, useEffect } from 'react';

export type Evento = {
  id: number;
  nome: string;
  tipo: string;
  icone?: string;
  data?: string;
  dataInicio?: string;
  dataFinal?: string;
  valor?: string;
  diaVencimento?: string;
  observacoes?: string;
};

type EventosContextType = {
  eventos: Evento[];
  adicionarEvento: (evento: Evento) => void;
  excluirEvento: (evento: Evento) => void;
  editarEvento: (evento: Evento) => void;
};

export const EventosContext = createContext<EventosContextType>({
  eventos: [],
  adicionarEvento: () => {},
  excluirEvento: () => {},
  editarEvento: () => {},
});

export function EventosProvider({ children }: { children: ReactNode }) {
  const [eventos, setEventos] = useState<Evento[]>([]);
  const [isLoaded, setIsLoaded] = useState(false); // evita salvar antes de carregar

  // Carrega os eventos salvos ao abrir o app
  useEffect(() => {
    async function loadEventos() {
      try {
        const json = await AsyncStorage.getItem('@datas_importantes:eventos');
        if (json) {
          const parsed = JSON.parse(json);
          setEventos(parsed);
          console.log("Eventos carregados do AsyncStorage:", parsed.length);
        }
      } catch (err) {
        console.error("Erro ao carregar eventos:", err);
      } finally {
        setIsLoaded(true);
      }
    }
    loadEventos();
  }, []);

  // Salva toda vez que a lista mudar (adicionar, editar, excluir)
  useEffect(() => {
    if (!isLoaded) return; // não salva antes de carregar

    async function saveEventos() {
      try {
        const json = JSON.stringify(eventos);
        await AsyncStorage.setItem('@datas_importantes:eventos', json);
        console.log("Eventos salvos no AsyncStorage:", eventos.length);
      } catch (err) {
        console.error("Erro ao salvar eventos:", err);
      }
    }
    saveEventos();
  }, [eventos, isLoaded]);

  function adicionarEvento(evento: Evento) {
    setEventos(prev => [...prev, evento]);
  }

  function excluirEvento(evento: Evento) {
    setEventos(prev => prev.filter(e => e.id !== evento.id));
  }

  function editarEvento(eventoAtualizado: Evento) {
    setEventos(prev =>
      prev.map(e => (e.id === eventoAtualizado.id ? eventoAtualizado : e))
    );
  }

  return (
    <EventosContext.Provider
      value={{
        eventos,
        adicionarEvento,
        excluirEvento,
        editarEvento,
      }}
    >
      {children}
    </EventosContext.Provider>
  );
}