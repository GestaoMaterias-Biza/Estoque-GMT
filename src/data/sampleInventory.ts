export const SAMPLE_INVENTORY_ROWS: Record<string, unknown>[] = [
  // Matéria Prima (parados > 1 ano)
  {
    'Ítem': 'EX-MP-01',
    'Descrição': '[Exemplo] Chapa Aço Inox 304 Escovado 2,0mm (1200x2000mm)',
    'Tipo': 'Matéria Prima',
    'Custo Total': 'R$ 48.620,00',
    'Última Movimentação': '14/06/2025',
  },
  {
    'Ítem': 'EX-MP-02',
    'Descrição': '[Exemplo] Barra Redonda Latão CLA 360 Ø 38,1mm',
    'Tipo': 'Matéria Prima',
    'Custo Total': 'R$ 31.450,80',
    'Última Movimentação': '03/02/2025',
  },
  {
    'Ítem': 'EX-MP-03',
    'Descrição': '[Exemplo] Resina Poliamida PA66 Fibra 30% Preta (Saco 25kg)',
    'Tipo': 'Matéria Prima',
    'Custo Total': 'R$ 19.840,00',
    'Última Movimentação': '22/09/2025',
  },
  {
    'Ítem': 'EX-MP-04',
    'Descrição': '[Exemplo] Tubo Mecânico Sem Costura ST-52 Ø 60x10mm',
    'Tipo': 'Matéria Prima',
    'Custo Total': 'R$ 27.310,40',
    'Última Movimentação': '18/11/2024',
  },
  // Matéria Prima (ativos < 1 ano)
  {
    'Ítem': 'EX-MP-05',
    'Descrição': '[Exemplo] Bobina Aço Galvanizado Z275 1,5mm',
    'Tipo': 'Matéria Prima',
    'Custo Total': 'R$ 112.400,00',
    'Última Movimentação': '18/10/2026',
  },
  {
    'Ítem': 'EX-MP-06',
    'Descrição': '[Exemplo] Perfil Extrudado Alumínio Liga 6063-T5',
    'Tipo': 'Matéria Prima',
    'Custo Total': 'R$ 64.900,00',
    'Última Movimentação': '09/11/2026',
  },

  // Material de Consumo (parados > 1 ano)
  {
    'Ítem': 'EX-MC-01',
    'Descrição': '[Exemplo] Disco de Corte Abrasivo 9" x 1/8" Caixa c/ 25 un.',
    'Tipo': 'Material de Consumo',
    'Custo Total': 'R$ 6.890,00',
    'Última Movimentação': '11/04/2025',
  },
  {
    'Ítem': 'EX-MC-02',
    'Descrição': '[Exemplo] Óleo Solúvel Sintético Biodegradável Tambor 200L',
    'Tipo': 'Material de Consumo',
    'Custo Total': 'R$ 14.200,00',
    'Última Movimentação': '27/07/2025',
  },
  {
    'Ítem': 'EX-MC-03',
    'Descrição': '[Exemplo] Eletrodo Revestido E7018 3,25mm Lata 20kg',
    'Tipo': 'Material de Consumo',
    'Custo Total': 'R$ 5.420,50',
    'Última Movimentação': '05/01/2025',
  },
  // Material de Consumo (ativos)
  {
    'Ítem': 'EX-MC-04',
    'Descrição': '[Exemplo] Luva Nitrílica Alta Abrasão CA 38.100 (Pares)',
    'Tipo': 'Material de Consumo',
    'Custo Total': 'R$ 18.750,00',
    'Última Movimentação': '25/11/2026',
  },

  // Outros Insumos (parados > 1 ano)
  {
    'Ítem': 'EX-OI-01',
    'Descrição': '[Exemplo] Embalagem Caixa Papelão Ondulado Triplex 600x400x400',
    'Tipo': 'Outros Insumos',
    'Custo Total': 'R$ 11.380,00',
    'Última Movimentação': '19/08/2025',
  },
  {
    'Ítem': 'EX-OI-02',
    'Descrição': '[Exemplo] Etiqueta Térmica Poliéster Prata Fosco 100x50mm',
    'Tipo': 'Outros Insumos',
    'Custo Total': 'R$ 4.190,20',
    'Última Movimentação': '30/03/2025',
  },
  {
    'Ítem': 'EX-OI-03',
    'Descrição': '[Exemplo] Filme Stretch Manual 500mm 25 Micras (Bobinas)',
    'Tipo': 'Outros Insumos',
    'Custo Total': 'R$ 7.640,00',
    'Última Movimentação': '02/10/2025',
  },
  // Outros Insumos (ativos)
  {
    'Ítem': 'EX-OI-04',
    'Descrição': '[Exemplo] Pallet PBR Tratado Fitosanitariamente 1000x1200',
    'Tipo': 'Outros Insumos',
    'Custo Total': 'R$ 24.500,00',
    'Última Movimentação': '12/10/2026',
  },

  // PA - Produto Acabado (parados > 1 ano)
  {
    'Ítem': 'EX-PA-01',
    'Descrição': '[Exemplo] Conjunto Válvula Proporcional Série VX-250',
    'Tipo': 'PA',
    'Custo Total': 'R$ 68.900,00',
    'Última Movimentação': '08/05/2025',
  },
  {
    'Ítem': 'EX-PA-02',
    'Descrição': '[Exemplo] Atuador Pneumático Dupla Ação AP-160',
    'Tipo': 'PA',
    'Custo Total': 'R$ 42.300,00',
    'Última Movimentação': '17/09/2025',
  },
  {
    'Ítem': 'EX-PA-03',
    'Descrição': '[Exemplo] Bloco Manifold Hidráulico 6 Estações Montado',
    'Tipo': 'PA',
    'Custo Total': 'R$ 29.750,00',
    'Última Movimentação': '12/12/2024',
  },
  // PA (ativos)
  {
    'Ítem': 'EX-PA-04',
    'Descrição': '[Exemplo] Unidade Hidráulica Compacta UH-4000 380V',
    'Tipo': 'PA',
    'Custo Total': 'R$ 186.000,00',
    'Última Movimentação': '28/11/2026',
  },
  {
    'Ítem': 'EX-PA-05',
    'Descrição': '[Exemplo] Regulador de Pressão Industrial RP-800',
    'Tipo': 'PA',
    'Custo Total': 'R$ 95.400,00',
    'Última Movimentação': '14/09/2026',
  },

  // PI - Produto Intermediário (parados > 1 ano)
  {
    'Ítem': 'EX-PI-01',
    'Descrição': '[Exemplo] Carcaça Usinada CNC Válvula VX-250 (Pré-montagem)',
    'Tipo': 'PI',
    'Custo Total': 'R$ 36.480,00',
    'Última Movimentação': '21/07/2025',
  },
  {
    'Ítem': 'EX-PI-02',
    'Descrição': '[Exemplo] Eixo Cremalheira Temperado 58 HRC Subconjunto B',
    'Tipo': 'PI',
    'Custo Total': 'R$ 22.150,00',
    'Última Movimentação': '04/03/2025',
  },
  {
    'Ítem': 'EX-PI-03',
    'Descrição': '[Exemplo] Flange Acoplamento DIN PN40 Retificada',
    'Tipo': 'PI',
    'Custo Total': 'R$ 15.690,00',
    'Última Movimentação': '15/10/2025',
  },
  // PI (ativos)
  {
    'Ítem': 'EX-PI-04',
    'Descrição': '[Exemplo] Êmbolo Usinado Bronze SAE 65 Subconjunto Principal',
    'Tipo': 'PI',
    'Custo Total': 'R$ 74.200,00',
    'Última Movimentação': '03/11/2026',
  },

  // Ferramentas (parados > 1 ano)
  {
    'Ítem': 'EX-FER-01',
    'Descrição': '[Exemplo] Fresa Topo Metal Duro 4 Cortes Ø 16mm AlTiN',
    'Tipo': 'Ferramentas',
    'Custo Total': 'R$ 18.920,00',
    'Última Movimentação': '09/06/2025',
  },
  {
    'Ítem': 'EX-FER-02',
    'Descrição': '[Exemplo] Inserto Intercambiável CNMG 120408 Classe P25 (Cx 10)',
    'Tipo': 'Ferramentas',
    'Custo Total': 'R$ 12.460,00',
    'Última Movimentação': '25/01/2025',
  },
  {
    'Ítem': 'EX-FER-03',
    'Descrição': '[Exemplo] Mandril Hidráulico HSK-A63 Ø 20mm Alta Precisão',
    'Tipo': 'Ferramentas',
    'Custo Total': 'R$ 9.840,00',
    'Última Movimentação': '19/08/2025',
  },
  // Ferramentas (ativos)
  {
    'Ítem': 'EX-FER-04',
    'Descrição': '[Exemplo] Broca Helicoidal Metal Duro Refrigeração Interna Ø 10mm',
    'Tipo': 'Ferramentas',
    'Custo Total': 'R$ 31.200,00',
    'Última Movimentação': '20/10/2026',
  },
  {
    'Ítem': 'EX-FER-05',
    'Descrição': '[Exemplo] Macho Máquina Helicoidal M12x1,75 HSS-E Co8',
    'Tipo': 'Ferramentas',
    'Custo Total': 'R$ 14.800,00',
    'Última Movimentação': '15/11/2026',
  },
];
