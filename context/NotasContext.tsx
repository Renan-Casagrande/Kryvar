import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useState, ReactNode, useEffect } from 'react';
import { STORAGE_KEYS } from "../helpers/storageKeys";

export type Nota = {
  id: string;
  titulo: string;
  texto: string;
  cor: string;
  dataCriacao: string;
  ultimaEdicao?: string;
};

type NotasContextType = {
  notas: Nota[];
  adicionarNota: (nota: Nota) => void;
  excluirNota: (nota: Nota) => void;
  editarNota: (nota: Nota) => void;
};

export const NotasContext = createContext<NotasContextType>({
  notas: [],
  adicionarNota: () => {},
  excluirNota: () => {},
  editarNota: () => {},
});

export function NotasProvider({ children }: { children: ReactNode }) {
  const [notas, setNotas] = useState<Nota[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const json = await AsyncStorage.getItem(STORAGE_KEYS.NOTAS);
        console.log("🔥 STORAGE KEY:", STORAGE_KEYS.EVENTOS);
        console.log("🔥 STORAGE VALUE:", json);
        if (json) setNotas(JSON.parse(json));
      } catch (err) {
        console.error("Erro ao carregar notas:", err);
      } finally {
        setIsLoaded(true);
      }
    })();
  }, []);

  useEffect(() => {
    if (!isLoaded) return;

    AsyncStorage.setItem(
      STORAGE_KEYS.NOTAS,
      JSON.stringify(notas)
    ).catch(err => console.error("Erro ao salvar notas:", err));
  }, [notas, isLoaded]);

  const adicionarNota = (nota: Nota) => {
    setNotas(prev => [...prev, nota]);
  };

  const excluirNota = (nota: Nota) => {
    setNotas(prev => prev.filter(n => n.id !== nota.id));
  };

  const editarNota = (notaAtualizada: Nota) => {
    setNotas(prev =>
      prev.map(n => (n.id === notaAtualizada.id ? notaAtualizada : n))
    );
  };

  return (
    <NotasContext.Provider value={{ notas, adicionarNota, excluirNota, editarNota }}>
      {children}
    </NotasContext.Provider>
  );
}