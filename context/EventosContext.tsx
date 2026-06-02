import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useState, ReactNode, useEffect } from 'react';
import { STORAGE_KEYS } from "../helpers/storageKeys";
import { cancelarNotificacoes } from "../helpers/notificacoes";

export type Evento = {
  id: string;
  nome: string;
  apelido?: string;
  tipo: "aniversario" | "casamento" | "financiamento" | "conta_mensal" | "ciclo" | "outro";
  icone?: string;

  data?: string;
  dataInicio?: string;
  dataFinal?: string;

  duracaoCiclo?: number; 
  duracaoPeriodo?: number;
  dataUltimaOcorrencia?: string;

  valor?: string;
  diaVencimento?: string;
  observacoes?: string;  

  notificacoesAgendadas?: boolean;
};

type EventosContextType = {
  eventos: Evento[];
  adicionarEvento: (evento: Evento) => void;
  excluirEvento: (evento: Evento) => Promise<void>;
  editarEvento: (evento: Evento) => void;
  limparEventos: () => void;
};

export const EventosContext = createContext<EventosContextType>({
  eventos: [],
  adicionarEvento: () => {},
  excluirEvento: async () => {},
  editarEvento: () => {},
  limparEventos: () => {},
});

export function EventosProvider({ children }: { children: ReactNode }) {
  const [eventos, setEventos] = useState<Evento[]>([]);
  const [isLoaded, setIsLoaded] = useState(false); // evita salvar antes de carregar

  // Carrega os eventos salvos ao abrir o app
  useEffect(() => {
    (async () => {
      try {
        const json = await AsyncStorage.getItem(STORAGE_KEYS.EVENTOS);
        console.log("🔥 STORAGE KEY:", STORAGE_KEYS.EVENTOS);
        console.log("🔥 STORAGE VALUE:", json);
        if (json) setEventos(JSON.parse(json));
      } catch (err) {
        console.error(err);
      } finally {
        setIsLoaded(true);
      }
    })();
  }, []);

  // Salva toda vez que a lista mudar (adicionar, editar, excluir)
  useEffect(() => {
    if (!isLoaded) return;

    AsyncStorage.setItem(
      STORAGE_KEYS.EVENTOS,
      JSON.stringify(eventos)
    ).catch(err => console.error("Erro ao salvar eventos:", err));
  }, [eventos, isLoaded]);

  const adicionarEvento = (evento: Evento) => {
    setEventos(prev => [...prev, evento]);
  };

  const excluirEvento = async (evento: Evento) => {
    await cancelarNotificacoes(evento.id);

    setEventos(prev => prev.filter(e => e.id !== evento.id));
  };

  const editarEvento = (eventoAtualizado: Evento) => {
    setEventos(prev =>
      prev.map(e => (e.id === eventoAtualizado.id ? eventoAtualizado : e))
    );
  };

  const limparEventos = () => {
    setEventos([]);
  };

  return (
    <EventosContext.Provider
      value={{ eventos, adicionarEvento, excluirEvento, editarEvento, limparEventos }}
    >
      {children}
    </EventosContext.Provider>
  );
}