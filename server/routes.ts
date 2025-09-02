import type { Express } from "express";
import type { Request, Response } from "express";
import { createServer, type Server } from "http";
import multer from "multer";
import fs from "fs";
import { storage } from "./storage";

interface BacenBankData {
  posicao: number;
  segmento: string;
  modalidade: string;
  instituicao: string;
  taxaJuros: number;
  taxaAnual: number;
  selected: boolean;
}

function getTipoContratoLabel(modalidade: string): string {
  const tipos: Record<string, string> = {
    '402101': 'Aquisição de outros bens - Pré-fixado',
    '401101': 'Aquisição de veículos - Pré-fixado',
    '218101': 'Crédito pessoal consignado INSS - Pré-fixado',
    '219101': 'Crédito pessoal consignado privado - Pré-fixado',
    '220101': 'Crédito pessoal consignado público - Pré-fixado',
    '221101': 'Crédito pessoal não consignado - Pré-fixado'
  };
  return tipos[modalidade] || 'Modalidade desconhecida';
}

export async function registerRoutes(app: Express): Promise<Server> {
  const upload = multer({ dest: "uploads/" });
  app.post("/api/upload-bacen-json", upload.single("file"), (req: Request, res: Response) => {
    // multer adiciona a propriedade 'file' ao req, mas o tipo do Express não reconhece
    const file = (req as any).file;
    if (!file) {
      return res.status(400).json({ error: "Arquivo não enviado" });
    }
    const filePath = file.path;
    try {
      const data = fs.readFileSync(filePath, "utf-8");
      const json = JSON.parse(data);
      // Aceita tanto um array direto quanto um objeto com propriedade 'value'
      const arr = Array.isArray(json) ? json : json.value;
      if (!arr || !Array.isArray(arr)) {
        throw new Error("Formato de arquivo JSON inválido");
      }
      const banks: BacenBankData[] = arr.map((item: any) => {
        try {
          return {
            posicao: item.Posicao ?? item.posicao ?? 0,
            segmento: item.Segmento ?? item.segmento ?? "Pessoa Física",
            modalidade: item.Modalidade ?? item.modalidade ?? "Modalidade desconhecida",
            instituicao: item.InstituicaoFinanceira ?? item.instituicao ?? '',
            taxaJuros: item.TaxaJurosAoMes ? Number(item.TaxaJurosAoMes.toString().replace(',', '.')) : (item.taxaJuros ?? 0),
            taxaAnual: item.TaxaJurosAoAno ? Number(item.TaxaJurosAoAno.toString().replace(',', '.')) : (item.taxaAnual ?? 0),
            selected: false
          };
        } catch (bankErr) {
          console.error('Erro ao mapear banco:', bankErr, item);
          return null;
        }
      }).filter(Boolean);
      res.json(banks);
    } catch (err) {
      console.error('Erro ao processar o arquivo JSON:', err);
      res.status(500).json({ error: "Erro ao processar o arquivo", details: err instanceof Error ? err.message : "Erro desconhecido" });
    } finally {
      fs.unlinkSync(filePath); // Remove o arquivo após o processamento
    }
  });

  // use storage to perform CRUD operations on the storage interface
  // e.g. storage.insertUser(user) or storage.getUserByUsername(username)

  const httpServer = createServer(app);
  return httpServer;
}
