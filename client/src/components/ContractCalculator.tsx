import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Calculator, TrendingDown, TrendingUp, DollarSign, AlertTriangle, Shield, BarChart3, PieChart, Target, FileText, Download, Calendar, CreditCard } from "lucide-react";

interface ContractData {
  valorLiquido: number;
  valorParcela: number;
  prazoOriginal: number;
  taxaMedia: number;
  dataContratacao: string;
  tipoContrato: string;
}

interface TipoContrato {
  label: string;
  modalidade: string;
}

interface BacenBankData {
  Posicao: number;
  Segmento: string;
  Modalidade: string;
  InstituicaoFinanceira: string;
  TaxaJurosAoMes: string;
  TaxaJurosAoAno: string;
}

interface BankData {
  instituicao: string;
  posicao: number;
  taxaJuros: number;
  taxaAnual: number;
  selected: boolean;
}

interface BacenModalState {
  isOpen: boolean;
  isLoading: boolean;
  banks: BankData[];
  selectedBanks: BankData[];
  averageRate: number;
}

interface CalculationResults {
  taxaEfetiva: number;
  novaParcela: number;
  novoPrazo: number;
  economiaTotal: number;
}

interface AbusiveAnalysis {
  isAbusive: boolean;
  severity: 'normal' | 'moderate' | 'high' | 'severe';
  multiplier: number;
  message: string;
}

interface PriceTableRow {
  mes: number;
  saldoDevedor: number;
  juros: number;
  amortizacao: number;
  parcela: number;
  totalAcumulado: number;
}

type PriceTableType = 'original' | 'novaParcela' | 'novoPrazo';

const TIPOS_CONTRATO: TipoContrato[] = [
  { label: 'Aquisição de outros bens - Pré-fixado', modalidade: '402101' },
  { label: 'Aquisição de veículos - Pré-fixado', modalidade: '401101' },
  { label: 'Crédito pessoal consignado INSS - Pré-fixado', modalidade: '218101' },
  { label: 'Crédito pessoal consignado privado - Pré-fixado', modalidade: '219101' },
  { label: 'Crédito pessoal consignado público - Pré-fixado', modalidade: '220101' },
  { label: 'Crédito pessoal não consignado - Pré-fixado', modalidade: '221101' }
];

export const ContractCalculator = () => {
  const [contractData, setContractData] = useState<ContractData>({
    valorLiquido: 783.33,
    valorParcela: 18.91,
    prazoOriginal: 84,
    taxaMedia: 1.562,
    dataContratacao: '',
    tipoContrato: '402101'
  });

  const [bacenModal, setBacenModal] = useState<BacenModalState>({
    isOpen: false,
    isLoading: false,
    banks: [],
    selectedBanks: [],
    averageRate: 0
  });

  const [results, setResults] = useState<CalculationResults>({
    taxaEfetiva: 0,
    novaParcela: 0,
    novoPrazo: 0,
    economiaTotal: 0,
  });

  const [abusiveAnalysis, setAbusiveAnalysis] = useState<AbusiveAnalysis>({
    isAbusive: false,
    severity: 'normal',
    multiplier: 0,
    message: '',
  });

  const [priceTableModal, setPriceTableModal] = useState<{
    isOpen: boolean;
    type: PriceTableType;
    title: string;
  }>({
    isOpen: false,
    type: 'original',
    title: ''
  });

  // Função para calcular taxa efetiva usando aproximação iterativa
  const calcularTaxaEfetiva = (PMT: number, PV: number, n: number): number => {
    let taxa = 0.01; // Taxa inicial de 1%
    let iteracoes = 0;
    const maxIteracoes = 1000;
    const precisao = 0.000001;

    while (iteracoes < maxIteracoes) {
      const valorCalculado = PV * taxa / (1 - Math.pow(1 + taxa, -n));
      const erro = valorCalculado - PMT;
      
      if (Math.abs(erro) < precisao) break;
      
      // Ajuste da taxa baseado no erro
      taxa = taxa - erro / (PV * n * Math.pow(1 + taxa, -n-1));
      iteracoes++;
    }
    
    return taxa;
  };

  // Função para calcular nova parcela
  const calcularNovaParcela = (PV: number, i: number, n: number): number => {
    return PV * i / (1 - Math.pow(1 + i, -n));
  };

  // Função para calcular novo prazo
  const calcularNovoPrazo = (PMT: number, PV: number, i: number): number => {
    const n = Math.log(PMT / (PMT - PV * i)) / Math.log(1 + i);
    return Math.round(n);
  };

  // Função para analisar abusividade
  const analisarAbusividade = (taxaEfetiva: number, taxaMedia: number): AbusiveAnalysis => {
    const multiplier = taxaEfetiva / taxaMedia;
    const percentualAcima = Math.round(((taxaEfetiva - taxaMedia) / taxaMedia) * 100);
    
    if (multiplier >= 3) {
      return {
        isAbusive: true,
        severity: 'severe',
        multiplier,
        message: `Alerta de juros abusivos (Taxa ${multiplier.toFixed(2)}x (${percentualAcima}%) acima da taxa média)`
      };
    } else if (multiplier >= 2) {
      return {
        isAbusive: true,
        severity: 'high',
        multiplier,
        message: `Alerta de juros abusivos (Taxa ${multiplier.toFixed(2)}x (${percentualAcima}%) acima da taxa média)`
      };
    } else if (multiplier >= 1.5) {
      return {
        isAbusive: true,
        severity: 'moderate',
        multiplier,
        message: `Alerta de juros abusivos (Taxa ${multiplier.toFixed(2)}x (${percentualAcima}%) acima da taxa média)`
      };
    } else {
      return {
        isAbusive: false,
        severity: 'normal',
        multiplier,
        message: ''
      };
    }
  };

  // Função para calcular evolução do saldo devedor
  const calcularEvolucaoSaldo = (valorInicial: number, parcela: number, taxa: number, prazo: number) => {
    const evolucao: Array<{mes: number, saldoOriginal: number, saldoRevisado: number}> = [];
    let saldoAtual = valorInicial;
    
    for (let mes = 0; mes <= prazo; mes++) {
      evolucao.push({
        mes,
        saldoOriginal: mes === 0 ? saldoAtual : evolucao[mes - 1].saldoOriginal,
        saldoRevisado: saldoAtual
      });
      
      if (mes < prazo && saldoAtual > 0) {
        const juros = saldoAtual * (taxa / 100);
        const amortizacao = parcela - juros;
        saldoAtual = Math.max(0, saldoAtual - amortizacao);
      }
    }
    
    return evolucao;
  };

  // Função para calcular evolução do contrato original
  const calcularEvolucaoOriginal = (valorInicial: number, parcela: number, taxaEfetiva: number, prazo: number) => {
    const evolucao: Array<{mes: number, saldo: number}> = [];
    let saldoAtual = valorInicial;
    
    for (let mes = 0; mes <= prazo; mes++) {
      if (mes === 0) {
        evolucao.push({ mes, saldo: saldoAtual });
      } else {
        const juros = saldoAtual * (taxaEfetiva / 100);
        const amortizacao = parcela - juros;
        saldoAtual = Math.max(0, saldoAtual - amortizacao);
        evolucao.push({ mes, saldo: saldoAtual });
      }
    }
    
    return evolucao;
  };

  // Função para calcular tabela Price completa
  const calcularTabelaPrice = (valorInicial: number, parcela: number, taxa: number, prazo: number): PriceTableRow[] => {
    const tabela: PriceTableRow[] = [];
    let saldoDevedor = valorInicial;
    let totalAcumulado = 0;
    
    for (let mes = 1; mes <= prazo; mes++) {
      const juros = saldoDevedor * (taxa / 100);
      const amortizacao = parcela - juros;
      totalAcumulado += parcela;
      
      tabela.push({
        mes,
        saldoDevedor: saldoDevedor > 0 ? saldoDevedor : 0,
        juros,
        amortizacao,
        parcela,
        totalAcumulado
      });
      
      saldoDevedor = Math.max(0, saldoDevedor - amortizacao);
      
      if (saldoDevedor <= 0.01) break; // Para evitar valores muito pequenos
    }
    
    return tabela;
  };

  // Função para obter dados da tabela Price baseado no tipo
  const obterDadosTabelaPrice = (type: PriceTableType): PriceTableRow[] => {
    const { valorLiquido } = contractData;
    
    switch (type) {
      case 'original':
        return calcularTabelaPrice(valorLiquido, contractData.valorParcela, results.taxaEfetiva, contractData.prazoOriginal);
      case 'novaParcela':
        return calcularTabelaPrice(valorLiquido, results.novaParcela, contractData.taxaMedia, contractData.prazoOriginal);
      case 'novoPrazo':
        return calcularTabelaPrice(valorLiquido, contractData.valorParcela, contractData.taxaMedia, results.novoPrazo);
      default:
        return [];
    }
  };

  // Função para abrir modal da tabela Price
  const abrirTabelaPrice = (type: PriceTableType) => {
    const titles = {
      original: 'Tabela PRICE - Análise Atual (Taxa Efetiva)',
      novaParcela: 'Tabela PRICE - Opção 1 (Nova Parcela)',
      novoPrazo: 'Tabela PRICE - Opção 2 (Novo Prazo)'
    };
    
    setPriceTableModal({
      isOpen: true,
      type,
      title: titles[type]
    });
  };

  useEffect(() => {
    const { valorLiquido, valorParcela, prazoOriginal, taxaMedia } = contractData;
    
    if (valorLiquido > 0 && valorParcela > 0 && prazoOriginal > 0) {
      const taxaEfetiva = calcularTaxaEfetiva(valorParcela, valorLiquido, prazoOriginal);
      const taxaMediaDecimal = taxaMedia / 100;
      const novaParcela = calcularNovaParcela(valorLiquido, taxaMediaDecimal, prazoOriginal);
      const novoPrazo = calcularNovoPrazo(valorParcela, valorLiquido, taxaMediaDecimal);
      const economiaTotal = valorParcela * prazoOriginal - valorParcela * novoPrazo;

      setResults({
        taxaEfetiva: taxaEfetiva * 100,
        novaParcela,
        novoPrazo,
        economiaTotal,
      });

      // Análise de abusividade
      const analysis = analisarAbusividade(taxaEfetiva * 100, taxaMedia);
      setAbusiveAnalysis(analysis);
    }
  }, [contractData]);

  const handleInputChange = (field: keyof ContractData, value: string) => {
    if (field === 'dataContratacao') {
      setContractData(prev => ({ ...prev, [field]: value }));
    } else {
      const numValue = parseFloat(value) || 0;
      setContractData(prev => ({ ...prev, [field]: numValue }));
    }
  };

  const handleSelectChange = (field: keyof ContractData, value: string) => {
    setContractData(prev => ({ ...prev, [field]: value }));
  };

  // Função para converter string com vírgula para número
  const parseDecimalFromBacen = (value: string): number => {
    return parseFloat(value.replace(',', '.'));
  };

  // Função para processar dados reais do BACEN
  const processarDadosBacen = (dadosRaw: BacenBankData[]): BankData[] => {
    return dadosRaw.map(banco => ({
      instituicao: banco.InstituicaoFinanceira,
      posicao: banco.Posicao,
      taxaJuros: parseDecimalFromBacen(banco.TaxaJurosAoMes),
      taxaAnual: parseDecimalFromBacen(banco.TaxaJurosAoAno),
      selected: false
    }));
  };

  // Função para buscar dados do BACEN
  const buscarDadosBacen = async () => {
    // Se já houver dados de bancos do JSON, abre o modal e mostra a tabela
    if (bacenModal.banks && Array.isArray(bacenModal.banks) && bacenModal.banks.length > 0) {
      setBacenModal(prev => ({ ...prev, isOpen: true }));
      return;
    }
    alert('Faça o upload do JSON das taxas de juros primeiro.');
  };

  // Função para toggle de seleção de banco
  const toggleBankSelection = (bankIndex: number) => {
    setBacenModal(prev => {
      const updatedBanks = [...prev.banks];
      updatedBanks[bankIndex].selected = !updatedBanks[bankIndex].selected;
      
      const selectedBanks = updatedBanks.filter(bank => bank.selected);
      const averageRate = selectedBanks.length > 0 
        ? selectedBanks.reduce((sum, bank) => sum + bank.taxaJuros, 0) / selectedBanks.length
        : 0;

      return {
        ...prev,
        banks: updatedBanks,
        selectedBanks,
        averageRate
      };
    });
  };

  // Função para aplicar a taxa média selecionada
  const aplicarTaxaMedia = () => {
    if (bacenModal.selectedBanks.length === 0) {
      alert('Selecione pelo menos um banco.');
      return;
    }

    setContractData(prev => ({
      ...prev,
      taxaMedia: bacenModal.averageRate
    }));

    setBacenModal(prev => ({ ...prev, isOpen: false }));
  };

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-bold text-foreground flex items-center justify-center gap-2">
            <Calculator className="h-8 w-8 text-primary" />
            Sistema de Cálculo Pericial Bancário
          </h1>
          <p className="text-lg font-semibold text-primary">
            SRS Bureau Jurídico
          </p>
          <p className="text-muted-foreground">
            Calcule revisões de contratos e compare diferentes cenários financeiros
          </p>
        </div>

        {/* Abusiveness Alert */}
        {abusiveAnalysis.isAbusive && (
          <Card className={`border-2 ${
            abusiveAnalysis.severity === 'severe' ? 'border-destructive bg-destructive/5' :
            abusiveAnalysis.severity === 'high' ? 'border-orange-500 bg-orange-500/5' :
            'border-yellow-500 bg-yellow-500/5'
          }`}>
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className={`h-6 w-6 mt-0.5 ${
                  abusiveAnalysis.severity === 'severe' ? 'text-destructive' :
                  abusiveAnalysis.severity === 'high' ? 'text-orange-500' :
                  'text-yellow-500'
                }`} />
                <div className="space-y-2 flex-1">
                  <div className={`text-lg font-bold ${
                    abusiveAnalysis.severity === 'severe' ? 'text-destructive' :
                    abusiveAnalysis.severity === 'high' ? 'text-orange-600' :
                    'text-yellow-600'
                  }`}>
                    TAXA IRREGULAR
                  </div>
                  <p className="text-foreground font-medium">
                    {abusiveAnalysis.message}
                  </p>
                  <div className="grid grid-cols-2 gap-4 mt-3">
                    <div className="text-sm">
                      <span className="text-muted-foreground">Taxa cobrada:</span>
                      <div className="font-mono font-bold text-foreground">
                        {results.taxaEfetiva.toFixed(2)}%
                      </div>
                    </div>
                    <div className="text-sm">
                      <span className="text-muted-foreground">Taxa mercado:</span>
                      <div className="font-mono font-bold text-foreground">
                        {contractData.taxaMedia.toFixed(2)}%
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}


        <div className="grid lg:grid-cols-2 gap-6">
          {/* Input Section */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <DollarSign className="h-5 w-5 text-financial-blue" />
                Dados do Contrato
              </CardTitle>
              <CardDescription>
                Insira as informações do contrato atual
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="valorLiquido">Valor Líquido (R$)</Label>
                  <Input
                    id="valorLiquido"
                    type="number"
                    step="0.01"
                    value={contractData.valorLiquido}
                    onChange={(e) => handleInputChange('valorLiquido', e.target.value)}
                    className="font-mono"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="valorParcela">Valor da Parcela (R$)</Label>
                  <Input
                    id="valorParcela"
                    type="number"
                    step="0.01"
                    value={contractData.valorParcela}
                    onChange={(e) => handleInputChange('valorParcela', e.target.value)}
                    className="font-mono"
                  />
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="prazoOriginal">Prazo Original (meses)</Label>
                  <Input
                    id="prazoOriginal"
                    type="number"
                    value={contractData.prazoOriginal}
                    onChange={(e) => handleInputChange('prazoOriginal', e.target.value)}
                    className="font-mono"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="taxaMedia">Taxa Média Mercado (%)</Label>
                  <Input
                    id="taxaMedia"
                    type="number"
                    step="0.001"
                    value={contractData.taxaMedia}
                    onChange={(e) => handleInputChange('taxaMedia', e.target.value)}
                    className="font-mono"
                  />
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="dataContratacao">Data da Contratação</Label>
                  <Input
                    id="dataContratacao"
                    type="date"
                    value={contractData.dataContratacao}
                    onChange={(e) => handleInputChange('dataContratacao', e.target.value)}
                    data-testid="input-data-contratacao"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="tipoContrato">Tipo de Contrato</Label>
                  <Select 
                    value={contractData.tipoContrato} 
                    onValueChange={(value) => handleSelectChange('tipoContrato', value)}
                  >
                    <SelectTrigger data-testid="select-tipo-contrato">
                      <SelectValue placeholder="Selecione o tipo de contrato" />
                    </SelectTrigger>
                    <SelectContent>
                      {TIPOS_CONTRATO.map((tipo) => (
                        <SelectItem key={tipo.modalidade} value={tipo.modalidade}>
                          {tipo.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              {/* Campo de upload de JSON das taxas de juros */}
              <div className="pt-4 border-t border-muted">
                <Label htmlFor="json-bacen-upload">Fazer upload de JSON das taxas de juros</Label>
                <Input
                  id="json-bacen-upload"
                  type="file"
                  accept=".json"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const formData = new FormData();
                    formData.append("file", file);
                    try {
                      const res = await fetch("/api/upload-bacen-json", {
                        method: "POST",
                        body: formData,
                      });
                      const banksResult = await res.json();
                      // Garante que banks seja sempre um array
                      const banks = Array.isArray(banksResult) ? banksResult : banksResult.data || banksResult.banks || [];
                      setBacenModal((prev) => ({ ...prev, banks, isOpen: true }));
                    } catch (err) {
                      alert("Erro ao enviar o arquivo JSON.");
                    }
                  }}
                  className="w-full mt-2"
                />
                <Button 
                  onClick={buscarDadosBacen}
                  variant="default"
                  className="w-full mt-4"
                  disabled={!contractData.dataContratacao || bacenModal.isLoading}
                  data-testid="button-buscar-bacen"
                >
                  {bacenModal.isLoading ? (
                    <>
                      <div className="animate-spin h-4 w-4 mr-2 border-2 border-white border-t-transparent rounded-full" />
                      Buscando dados...
                    </>
                  ) : (
                    <>
                      <Download className="h-4 w-4 mr-2" />
                      Buscar Taxa Média Automaticamente (BACEN)
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Results Section */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-financial-green" />
                Análise Atual
              </CardTitle>
              <CardDescription>
                Taxa efetiva aplicada no contrato
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="bg-financial-light p-4 rounded-lg">
                  <div className="text-2xl font-bold text-financial-blue">
                    {results.taxaEfetiva.toFixed(4)}% a.m.
                  </div>
                  <div className="text-sm text-muted-foreground">
                    Taxa efetiva aplicada
                  </div>
                </div>
                
                <div className="text-sm text-muted-foreground mb-4">
                  <strong>Valor total pago:</strong> R$ {(contractData.valorParcela * contractData.prazoOriginal).toFixed(2)}
                </div>
                
                <Button 
                  onClick={() => abrirTabelaPrice('original')}
                  variant="outline" 
                  className="w-full"
                  data-testid="button-tabela-price-original"
                >
                  <FileText className="h-4 w-4 mr-2" />
                  Visualizar Tabela PRICE
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Revision Options */}
        <div className="grid md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-financial-blue">Opção 1: Nova Parcela</CardTitle>
              <CardDescription>
                Mantém o prazo original com taxa do mercado
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="bg-card border-2 border-financial-blue/20 p-4 rounded-lg">
                <div className="text-2xl font-bold text-financial-blue">
                  R$ {results.novaParcela.toFixed(2)}
                </div>
                <div className="text-sm text-muted-foreground">Nova parcela mensal</div>
              </div>
              
              <Separator />
              
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span>Prazo:</span>
                  <span className="font-mono">{contractData.prazoOriginal} meses</span>
                </div>
                <div className="flex justify-between">
                  <span>Taxa aplicada:</span>
                  <span className="font-mono">{contractData.taxaMedia}% a.m.</span>
                </div>
                <div className="flex justify-between">
                  <span>Total a pagar:</span>
                  <span className="font-mono">R$ {(results.novaParcela * contractData.prazoOriginal).toFixed(2)}</span>
                </div>
              </div>

              {(() => {
                const economiaOpcao1 = (contractData.valorParcela * contractData.prazoOriginal) - (results.novaParcela * contractData.prazoOriginal);
                const economiaOpcao2 = results.economiaTotal;
                const isMaiorEconomia = economiaOpcao1 > economiaOpcao2;
                
                return economiaOpcao1 > 0 ? (
                  <>
                    <Separator />
                    <div className={`p-3 rounded-lg ${
                      isMaiorEconomia ? 'bg-success/10' : 'bg-warning/10'
                    }`}>
                      <div className={`flex items-center gap-2 ${
                        isMaiorEconomia ? 'text-success' : 'text-warning'
                      }`}>
                        <TrendingDown className="h-4 w-4" />
                        <span className="font-semibold">Economia Total</span>
                      </div>
                      <div className={`text-xl font-bold ${
                        isMaiorEconomia ? 'text-success' : 'text-warning'
                      }`}>
                        R$ {economiaOpcao1.toFixed(2)}
                      </div>
                    </div>
                  </>
                ) : null;
              })()}
              
              <div className="pt-4 border-t border-muted">
                <Button 
                  onClick={() => abrirTabelaPrice('novaParcela')}
                  variant="outline" 
                  className="w-full"
                  data-testid="button-tabela-price-nova-parcela"
                >
                  <FileText className="h-4 w-4 mr-2" />
                  Visualizar Tabela PRICE
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-financial-green">Opção 2: Novo Prazo</CardTitle>
              <CardDescription>
                Mantém a parcela atual com taxa do mercado
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="bg-card border-2 border-financial-green/20 p-4 rounded-lg">
                <div className="text-2xl font-bold text-financial-green">
                  {results.novoPrazo} meses
                </div>
                <div className="text-sm text-muted-foreground">Novo prazo</div>
              </div>
              
              <Separator />
              
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span>Parcela:</span>
                  <span className="font-mono">R$ {contractData.valorParcela.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Taxa aplicada:</span>
                  <span className="font-mono">{contractData.taxaMedia}% a.m.</span>
                </div>
                <div className="flex justify-between">
                  <span>Total a pagar:</span>
                  <span className="font-mono">R$ {(contractData.valorParcela * results.novoPrazo).toFixed(2)}</span>
                </div>
              </div>

              {(() => {
                const economiaOpcao1 = (contractData.valorParcela * contractData.prazoOriginal) - (results.novaParcela * contractData.prazoOriginal);
                const economiaOpcao2 = results.economiaTotal;
                const isMaiorEconomia = economiaOpcao2 > economiaOpcao1;
                
                return results.economiaTotal > 0 ? (
                  <>
                    <Separator />
                    <div className={`p-3 rounded-lg ${
                      isMaiorEconomia ? 'bg-success/10' : 'bg-warning/10'
                    }`}>
                      <div className={`flex items-center gap-2 ${
                        isMaiorEconomia ? 'text-success' : 'text-warning'
                      }`}>
                        <TrendingDown className="h-4 w-4" />
                        <span className="font-semibold">Economia Total</span>
                      </div>
                      <div className={`text-xl font-bold ${
                        isMaiorEconomia ? 'text-success' : 'text-warning'
                      }`}>
                        R$ {results.economiaTotal.toFixed(2)}
                      </div>
                    </div>
                  </>
                ) : null;
              })()}
              
              <div className="pt-4 border-t border-muted">
                <Button 
                  onClick={() => abrirTabelaPrice('novoPrazo')}
                  variant="outline" 
                  className="w-full"
                  data-testid="button-tabela-price-novo-prazo"
                >
                  <FileText className="h-4 w-4 mr-2" />
                  Visualizar Tabela PRICE
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Visualization Section */}
        <div className="space-y-6">
          {/* Indicators Section */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-5 w-5 text-primary" />
                Indicadores de Economia
              </CardTitle>
              <CardDescription>
                Resumo visual dos benefícios da revisão
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid md:grid-cols-3 gap-6">
                {/* Economia Total */}
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <TrendingDown className="h-5 w-5 text-success" />
                    <span className="font-semibold">Economia Total</span>
                  </div>
                  <div className="text-2xl font-bold text-success">
                    R$ {results.economiaTotal.toFixed(2)}
                  </div>
                  <Progress 
                    value={Math.min(((results.economiaTotal / (contractData.valorParcela * contractData.prazoOriginal)) * 100), 100)} 
                    className="h-2"
                  />
                  <div className="text-sm text-muted-foreground">
                    {((results.economiaTotal / (contractData.valorParcela * contractData.prazoOriginal)) * 100).toFixed(1)}% de economia
                  </div>
                </div>

                {/* Redução Parcela */}
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <DollarSign className="h-5 w-5 text-financial-blue" />
                    <span className="font-semibold">Redução da Parcela</span>
                  </div>
                  <div className="text-2xl font-bold text-financial-blue">
                    R$ {(contractData.valorParcela - results.novaParcela).toFixed(2)}
                  </div>
                  <Progress 
                    value={Math.min(((contractData.valorParcela - results.novaParcela) / contractData.valorParcela) * 100, 100)} 
                    className="h-2"
                  />
                  <div className="text-sm text-muted-foreground">
                    {(((contractData.valorParcela - results.novaParcela) / contractData.valorParcela) * 100).toFixed(1)}% de redução
                  </div>
                </div>

                {/* Redução Prazo */}
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <BarChart3 className="h-5 w-5 text-financial-green" />
                    <span className="font-semibold">Redução do Prazo</span>
                  </div>
                  <div className="text-2xl font-bold text-financial-green">
                    {contractData.prazoOriginal - results.novoPrazo} meses
                  </div>
                  <Progress 
                    value={Math.min(((contractData.prazoOriginal - results.novoPrazo) / contractData.prazoOriginal) * 100, 100)} 
                    className="h-2"
                  />
                  <div className="text-sm text-muted-foreground">
                    {(((contractData.prazoOriginal - results.novoPrazo) / contractData.prazoOriginal) * 100).toFixed(1)}% de redução
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Comparative Table */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <PieChart className="h-5 w-5 text-primary" />
                Tabela Comparativa
              </CardTitle>
              <CardDescription>
                Comparação detalhada entre contrato original e revisado
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Parâmetro</TableHead>
                    <TableHead>Contrato Original</TableHead>
                    <TableHead>Opção 1 (Nova Parcela)</TableHead>
                    <TableHead>Opção 2 (Novo Prazo)</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <TableRow>
                    <TableCell className="font-medium">Taxa Mensal</TableCell>
                    <TableCell className="font-mono text-destructive">{results.taxaEfetiva.toFixed(4)}%</TableCell>
                    <TableCell className="font-mono text-success">{contractData.taxaMedia.toFixed(3)}%</TableCell>
                    <TableCell className="font-mono text-success">{contractData.taxaMedia.toFixed(3)}%</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium">Valor da Parcela</TableCell>
                    <TableCell className="font-mono">R$ {contractData.valorParcela.toFixed(2)}</TableCell>
                    <TableCell className="font-mono text-financial-blue">R$ {results.novaParcela.toFixed(2)}</TableCell>
                    <TableCell className="font-mono">R$ {contractData.valorParcela.toFixed(2)}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium">Prazo (meses)</TableCell>
                    <TableCell className="font-mono">{contractData.prazoOriginal}</TableCell>
                    <TableCell className="font-mono">{contractData.prazoOriginal}</TableCell>
                    <TableCell className="font-mono text-financial-green">{results.novoPrazo}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium">Total a Pagar</TableCell>
                    <TableCell className="font-mono text-destructive">R$ {(contractData.valorParcela * contractData.prazoOriginal).toFixed(2)}</TableCell>
                    <TableCell className="font-mono text-success">R$ {(results.novaParcela * contractData.prazoOriginal).toFixed(2)}</TableCell>
                    <TableCell className="font-mono text-success">R$ {(contractData.valorParcela * results.novoPrazo).toFixed(2)}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium">Economia</TableCell>
                    <TableCell className="font-mono">-</TableCell>
                    <TableCell className="font-mono text-success">R$ {((contractData.valorParcela * contractData.prazoOriginal) - (results.novaParcela * contractData.prazoOriginal)).toFixed(2)}</TableCell>
                    <TableCell className="font-mono text-success">R$ {results.economiaTotal.toFixed(2)}</TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {/* Balance Evolution Chart */}
          {results.taxaEfetiva > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5 text-primary" />
                  Evolução do Saldo Devedor
                </CardTitle>
                <CardDescription>
                  Comparação da evolução do saldo ao longo do tempo
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={(() => {
                        const evolucaoOriginal = calcularEvolucaoOriginal(contractData.valorLiquido, contractData.valorParcela, results.taxaEfetiva, contractData.prazoOriginal);
                        const evolucaoRevisada = calcularEvolucaoSaldo(contractData.valorLiquido, results.novaParcela, contractData.taxaMedia, contractData.prazoOriginal);
                        
                        return evolucaoOriginal.map((item, index) => ({
                          mes: item.mes,
                          "Contrato Original": item.saldo,
                          "Contrato Revisado": evolucaoRevisada[index]?.saldoRevisado || 0
                        }));
                      })()}
                      margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis 
                        dataKey="mes" 
                        label={{ value: 'Meses', position: 'insideBottom', offset: -5 }}
                      />
                      <YAxis 
                        label={{ value: 'Saldo (R$)', angle: -90, position: 'insideLeft' }}
                        tickFormatter={(value) => `R$ ${value.toFixed(0)}`}
                      />
                      <Tooltip 
                        formatter={(value: number) => [`R$ ${value.toFixed(2)}`, '']}
                        labelFormatter={(label) => `Mês ${label}`}
                      />
                      <Legend />
                      <Line 
                        type="monotone" 
                        dataKey="Contrato Original" 
                        stroke="hsl(var(--destructive))" 
                        strokeWidth={2}
                        dot={false}
                      />
                      <Line 
                        type="monotone" 
                        dataKey="Contrato Revisado" 
                        stroke="hsl(var(--success))" 
                        strokeWidth={2}
                        dot={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Modal da Tabela PRICE */}
      <Dialog open={priceTableModal.isOpen} onOpenChange={(isOpen) => setPriceTableModal(prev => ({ ...prev, isOpen }))}>
        <DialogContent className="max-w-5xl max-h-[90vh]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              {priceTableModal.title}
            </DialogTitle>
          </DialogHeader>
          
          <ScrollArea className="h-[70vh] pr-4">
            <div className="space-y-4">
              {(() => {
                const dadosTabela = obterDadosTabelaPrice(priceTableModal.type);
                const totalJuros = dadosTabela.reduce((acc, row) => acc + row.juros, 0);
                const totalAmortizado = dadosTabela.reduce((acc, row) => acc + row.amortizacao, 0);
                const totalPago = dadosTabela.length > 0 ? dadosTabela[dadosTabela.length - 1].totalAcumulado : 0;
                
                return (
                  <>
                    {/* Resumo */}
                    <div className="grid grid-cols-3 gap-4 p-4 bg-muted/50 rounded-lg">
                      <div className="text-center">
                        <div className="text-sm text-muted-foreground">Total Juros</div>
                        <div className="text-lg font-bold text-destructive">
                          R$ {totalJuros.toFixed(2)}
                        </div>
                      </div>
                      <div className="text-center">
                        <div className="text-sm text-muted-foreground">Total Amortizado</div>
                        <div className="text-lg font-bold text-financial-blue">
                          R$ {totalAmortizado.toFixed(2)}
                        </div>
                      </div>
                      <div className="text-center">
                        <div className="text-sm text-muted-foreground">Total Pago</div>
                        <div className="text-lg font-bold text-financial-green">
                          R$ {totalPago.toFixed(2)}
                        </div>
                      </div>
                    </div>
                    
                    {/* Tabela */}
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="text-center">Mês</TableHead>
                          <TableHead className="text-center">Saldo Devedor</TableHead>
                          <TableHead className="text-center">Juros</TableHead>
                          <TableHead className="text-center">Amortização</TableHead>
                          <TableHead className="text-center">Parcela</TableHead>
                          <TableHead className="text-center">Total Acumulado</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {dadosTabela.map((row, index) => (
                          <TableRow key={index} className={index % 2 === 0 ? 'bg-muted/30' : ''}>
                            <TableCell className="text-center font-mono">{row.mes}</TableCell>
                            <TableCell className="text-center font-mono">
                              R$ {row.saldoDevedor.toFixed(2)}
                            </TableCell>
                            <TableCell className="text-center font-mono text-destructive">
                              R$ {row.juros.toFixed(2)}
                            </TableCell>
                            <TableCell className="text-center font-mono text-financial-blue">
                              R$ {row.amortizacao.toFixed(2)}
                            </TableCell>
                            <TableCell className="text-center font-mono font-semibold">
                              R$ {row.parcela.toFixed(2)}
                            </TableCell>
                            <TableCell className="text-center font-mono text-financial-green">
                              R$ {row.totalAcumulado.toFixed(2)}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </>
                );
              })()}
            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>

      {/* Modal de Seleção de Bancos BACEN */}
      <Dialog open={bacenModal.isOpen} onOpenChange={(isOpen) => setBacenModal(prev => ({ ...prev, isOpen }))}>
        <DialogContent className="max-w-4xl max-h-[90vh]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CreditCard className="h-5 w-5" />
              Taxa Média do Mercado - BACEN
            </DialogTitle>
          </DialogHeader>
          
          <ScrollArea className="h-[70vh] pr-4">
            <div className="space-y-4">
              <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                {/* Lista de Bancos */}
                <div className="lg:col-span-3 space-y-4">
                  <h3 className="text-lg font-semibold">Selecione os bancos para calcular a taxa média:</h3>
                  
                  <div className="space-y-2">
                    {bacenModal.banks.map((bank, index) => (
                      <div
                        key={index}
                        className={`flex items-center space-x-3 p-3 border rounded-lg cursor-pointer transition-colors ${
                          bank.selected ? 'bg-primary/10 border-primary' : 'border-muted hover:bg-muted/50'
                        }`}
                        onClick={() => toggleBankSelection(index)}
                      >
                        <Checkbox
                          checked={bank.selected}
                          onChange={() => toggleBankSelection(index)}
                          data-testid={`checkbox-banco-${index}`}
                        />
                        <div className="flex-1">
                          <div className="font-semibold">{bank.instituicao}</div>
                          <div className="text-sm text-muted-foreground">Posição: {bank.posicao}º no ranking</div>
                        </div>
                        <div className="text-right">
                          <div className="font-bold text-lg">{bank.taxaJuros.toFixed(2)}%</div>
                          <div className="text-sm text-muted-foreground">Taxa mensal</div>
                          <div className="text-xs text-muted-foreground">{bank.taxaAnual.toFixed(2)}% ao ano</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Resumo e Ações */}
                <div className="space-y-4">
                  <div className="sticky top-0">
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-lg">Taxa Média Calculada</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="text-center space-y-3">
                          <div className="text-3xl font-bold text-primary">
                            {bacenModal.averageRate.toFixed(2)}%
                          </div>
                          <div className="text-sm text-muted-foreground">
                            Baseado em {bacenModal.selectedBanks.length} banco(s) selecionado(s)
                          </div>
                          
                          <div className="space-y-2 pt-4">
                            <Button
                              onClick={aplicarTaxaMedia}
                              className="w-full"
                              disabled={bacenModal.selectedBanks.length === 0}
                              data-testid="button-aplicar-taxa"
                            >
                              Aplicar Taxa
                            </Button>
                            
                            <Button
                              variant="outline"
                              onClick={() => setBacenModal(prev => ({ ...prev, isOpen: false }))}
                              className="w-full"
                              data-testid="button-cancelar-bacen"
                            >
                              Cancelar
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    {bacenModal.selectedBanks.length > 0 && (
                      <Card className="mt-4">
                        <CardHeader>
                          <CardTitle className="text-sm">Bancos Selecionados</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2">
                          {bacenModal.selectedBanks.map((bank, index) => (
                            <div key={index} className="flex justify-between text-sm">
                              <span className="truncate mr-2">{bank.instituicao}</span>
                              <span className="font-mono">{bank.taxaJuros.toFixed(2)}%</span>
                            </div>
                          ))}
                        </CardContent>
                      </Card>
                    )}
                  </div>
                </div>
              </div>

              <div className="text-sm text-muted-foreground bg-muted/50 p-3 rounded-lg">
                <strong>Informação:</strong> Os dados são capturados em tempo real do sistema de estatísticas do Banco Central do Brasil (BACEN) 
                com base na data de contratação e modalidade selecionadas. 
                <strong>Total de bancos encontrados: {bacenModal.banks.length}</strong>. 
                Selecione os bancos que deseja considerar no cálculo da taxa média de mercado.
              </div>
            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>
    </div>
  );
};