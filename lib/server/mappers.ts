import type {
  Pond,
  Farm,
  FarmTask,
  IoTDevice,
  AiInsight,
  BsfBatch,
  BsfFeedAllocation,
  CircularWallet,
  PointTransaction,
  WasteContribution,
  RetailFishProduct,
  FishOrder,
  SupplyAllocationOffer,
  Lead,
  EscalationTicket,
  FishSpecies,
  CycleStage,
  PondStatus,
} from '@/lib/types';
import { toIsoDate, toIsoString, toNum } from './db';
import type { PoolRow } from './pools/registry';

type Row = Record<string, unknown>;

export function mapFarmRow(r: Row): Farm {
  return {
    id: String(r.id),
    partnerToken: String(r.partner_token || ''),
    name: String(r.name),
    ownerUserId: String(r.owner_user_id),
    city: String(r.city || ''),
    province: String(r.province || ''),
    totalAreaM2: toNum(r.total_area_m2, 0),
    sensorLastSyncedText: 'Terhubung · Live IoT',
  };
}

export function mapPoolRowToPond(r: PoolRow): Pond {
  const readiness = String(r.readiness_status || 'Belum Siap') as Pond['harvest']['readinessStatus'];
  const stage = String(r.cycle_stage || 'Pertumbuhan') as CycleStage;
  const species = String(r.species || 'Lele') as FishSpecies;
  const status: PondStatus = 'Baik';

  return {
    id: String(r.id),
    farmId: String(r.farm_id || 'FARM-0028'),
    name: String(r.name),
    species,
    status,
    areaM2: toNum(r.area_m2, 200),
    depthM: toNum(r.depth_m, 1.5),
    stockedDate: toIsoDate(r.stocked_date, ''),
    initialPopulation: toNum(r.initial_population, 3000),
    cycleDay: toNum(r.cycle_day, 1),
    cycleStage: stage,
    imageUrl: String(r.image_url || '/images/pond-1.jpg'),
    telemetry: {
      recordedAt: '',
      ph: null,
      temperatureC: null,
      dissolvedOxygenMgL: null,
      turbidityNtu: null,
      tdsPpm: null,
      ammoniaMgL: null,
      trend: {
        ph: 'stable',
        temperatureC: 'stable',
        dissolvedOxygenMgL: 'stable',
        turbidityNtu: 'stable',
        tdsPpm: 'stable',
      },
    },
    telemetryHistory: [],
    harvest: {
      estimatedBiomassKg: toNum(r.estimated_biomass_kg, 0),
      avgWeightG: toNum(r.avg_weight_g, 0),
      targetSizeRangeG: String(r.target_size_range_g || '300-400g'),
      survivalRatePct: toNum(r.survival_rate_pct, 92),
      windowStart: toIsoDate(r.harvest_window_start, '-'),
      windowEnd: toIsoDate(r.harvest_window_end, '-'),
      readinessStatus: readiness,
      aiConfidencePct: toNum(r.ai_confidence_pct, 90),
    },
    feed: {
      dailyTargetKg: toNum(r.daily_feed_target_kg, 12),
      realizedTodayKg: toNum(r.realized_feed_today_kg, 0),
      bsfMaggotSharePct: toNum(r.bsf_maggot_share_pct, 25),
      nextFeedTime: String(r.next_feed_time || '16:30 WIB'),
    },
    sensor: {
      health: 'offline',
      issues: [],
      locationGroup: r.location_group,
      sourceType: r.source_type,
      readings: [],
    },
  };
}

export function mapTaskRow(r: Row): FarmTask {
  return {
    id: String(r.id),
    pondId: String(r.pond_id || ''),
    title: String(r.title),
    scheduledTime: String(r.scheduled_time || '08:00 WIB'),
    category: (String(r.category || 'Pakan') as FarmTask['category']),
    completed: Boolean(r.completed),
  };
}

export function mapDeviceRow(r: Row): IoTDevice {
  const lastPing = r.last_ping_at ? new Date(String(r.last_ping_at)) : null;
  const diffMin = lastPing && !Number.isNaN(lastPing.getTime())
    ? Math.max(0, Math.round((Date.now() - lastPing.getTime()) / 60000))
    : 1;
  return {
    id: String(r.id),
    pondId: String(r.pond_id || ''),
    pondName: String(r.pond_name || 'Kolam'),
    name: String(r.name),
    type: String(r.device_type || 'Sensor pH') as IoTDevice['type'],
    status: String(r.status || 'Online') as IoTDevice['status'],
    batteryPct: toNum(r.battery_pct, 100),
    lastPingText: diffMin <= 1 ? 'Baru saja' : `${diffMin} menit lalu`,
  };
}

export function mapInsightRow(r: Row): AiInsight {
  return {
    id: String(r.id),
    pondId: String(r.pond_id || ''),
    severity: String(r.severity || 'Perhatian') as AiInsight['severity'],
    parameterLabel: String(r.parameter_label),
    currentValueText: String(r.current_value_text),
    safeThresholdText: String(r.safe_threshold_text),
    title: String(r.title),
    summary: String(r.summary),
    recommendedActions: Array.isArray(r.recommended_actions)
      ? (r.recommended_actions as string[])
      : [],
    resolved: Boolean(r.resolved),
  };
}

export function mapBsfBatchRow(r: Row): BsfBatch {
  return {
    id: String(r.id),
    farmId: String(r.farm_id || 'FARM-0028'),
    name: String(r.name),
    dayOfCycle: toNum(r.day_of_cycle, 1),
    status: String(r.status || 'Normal') as BsfBatch['status'],
    organicInputTotalKg: toNum(r.organic_input_total_kg, 0),
    estimatedMaggotYieldKg: toNum(r.estimated_maggot_yield_kg, 0),
    harvestedMaggotKg: toNum(r.harvested_maggot_kg, 0),
    allocatedToFeedKg: toNum(r.allocated_to_feed_kg, 0),
    mediaTempC: toNum(r.media_temp_c, 30),
    mediaHumidityPct: toNum(r.media_humidity_pct, 65),
    estimatedHarvestDate: toIsoDate(r.estimated_harvest_date, ''),
    sourceContributionIds: Array.isArray(r.source_contribution_ids)
      ? (r.source_contribution_ids as string[])
      : [],
  };
}

export function mapBsfAllocationRow(r: Row): BsfFeedAllocation {
  return {
    id: String(r.id),
    batchId: String(r.batch_id),
    pondId: String(r.pond_id),
    pondName: String(r.pond_name),
    maggotKg: toNum(r.maggot_kg, 0),
    allocatedAt: toIsoString(r.allocated_at),
  };
}

export function mapPointTxRow(r: Row): PointTransaction {
  return {
    id: String(r.id),
    walletId: String(r.wallet_id),
    type: String(r.tx_type) as PointTransaction['type'],
    pointsDelta: toNum(r.points_delta, 0),
    rupiahEquivalent: toNum(r.rupiah_equivalent, 0),
    referenceId: String(r.reference_id),
    description: String(r.description),
    createdAt: toIsoString(r.created_at),
  };
}

export function mapWalletRow(r: Row, txs: PointTransaction[]): CircularWallet {
  return {
    id: String(r.id),
    userId: String(r.user_id),
    ownerName: String(r.owner_name),
    balancePoints: toNum(r.balance_points, 0),
    lifetimeEarnedPoints: toNum(r.lifetime_earned_points, 0),
    lifetimeRedeemedPoints: toNum(r.lifetime_redeemed_points, 0),
    totalWasteContributedKg: toNum(r.total_waste_contributed_kg, 0),
    qrCodePayload: String(r.qr_code_payload),
    transactions: txs,
  };
}

export function mapContributionRow(r: Row): WasteContribution {
  return {
    id: String(r.id),
    contributorUserId: String(r.contributor_user_id || ''),
    contributorName: String(r.contributor_name),
    contributorRole: String(r.contributor_role) as WasteContribution['contributorRole'],
    category: String(r.category) as WasteContribution['category'],
    categoryLabel: String(r.category_label),
    estimatedKg: toNum(r.estimated_kg, 0),
    actualKg: r.actual_kg != null ? toNum(r.actual_kg) : undefined,
    qualityGrade: r.quality_grade ? (String(r.quality_grade) as WasteContribution['qualityGrade']) : undefined,
    pickupDate: toIsoDate(r.pickup_date, ''),
    pickupSlot: String(r.pickup_slot || '08:00 - 10:00 WIB'),
    pickupAddress: String(r.pickup_address),
    status: String(r.status) as WasteContribution['status'],
    pointsAwarded: toNum(r.points_awarded, 0),
    bsfBatchId: r.bsf_batch_id ? String(r.bsf_batch_id) : undefined,
    rejectionReason: r.rejection_reason ? String(r.rejection_reason) : undefined,
    createdAt: toIsoString(r.created_at),
    verifiedAt: r.verified_at ? toIsoString(r.verified_at) : undefined,
  };
}

export function mapProductRow(r: Row): RetailFishProduct {
  return {
    id: String(r.id),
    name: String(r.name),
    species: String(r.species) as FishSpecies,
    farmName: String(r.farm_name),
    distanceKm: toNum(r.distance_km, 12),
    pricePerKgIdr: toNum(r.price_per_kg_idr, 0),
    sizeGradeLabel: String(r.size_grade_label),
    stockAvailableKg: toNum(r.stock_available_kg, 0),
    harvestedLabel: String(r.harvested_label),
    imageUrl: String(r.image_url || '/images/pond-4.jpg'),
  };
}

export function mapOrderRow(r: Row, allocationIds: string[] = []): FishOrder {
  return {
    id: String(r.id),
    buyerUserId: String(r.buyer_user_id || ''),
    buyerName: String(r.buyer_name),
    buyerChannel: String(r.buyer_channel) as FishOrder['buyerChannel'],
    species: String(r.species) as FishSpecies,
    sizeGradeLabel: String(r.size_grade_label),
    quantityKg: toNum(r.quantity_kg, 0),
    pricePerKgIdr: toNum(r.price_per_kg_idr, 0),
    frequency: String(r.frequency || 'Sekali') as FishOrder['frequency'],
    fulfilmentType: String(r.fulfilment_type || 'Antar Kurir Fiscycle') as FishOrder['fulfilmentType'],
    deliveryDate: toIsoDate(r.delivery_date, ''),
    deliveryAddress: String(r.delivery_address),
    subtotalIdr: toNum(r.subtotal_idr, 0),
    shippingIdr: toNum(r.shipping_idr, 0),
    pointsRedeemed: toNum(r.points_redeemed, 0),
    discountIdr: toNum(r.discount_idr, 0),
    totalIdr: toNum(r.total_idr, 0),
    status: String(r.status) as FishOrder['status'],
    allocationIds,
    createdAt: toIsoString(r.created_at),
  };
}

export function mapOfferRow(r: Row): SupplyAllocationOffer {
  return {
    id: String(r.id),
    orderId: String(r.order_id),
    buyerName: String(r.buyer_name),
    buyerCity: String(r.buyer_city || 'Surabaya'),
    species: String(r.species) as FishSpecies,
    sizeGradeLabel: String(r.size_grade_label),
    allocatedKg: toNum(r.allocated_kg, 0),
    pricePerKgIdr: toNum(r.price_per_kg_idr, 0),
    estimatedPayoutIdr: toNum(r.estimated_payout_idr, 0),
    farmId: String(r.farm_id || 'FARM-0028'),
    pondId: String(r.pond_id || ''),
    pondName: String(r.pond_name),
    targetHarvestDate: toIsoDate(r.target_harvest_date, ''),
    aiMatchScorePct: toNum(r.ai_match_score_pct, 90),
    status: String(r.status || 'Ditawarkan') as SupplyAllocationOffer['status'],
    createdAt: toIsoString(r.created_at),
  };
}

export function mapLeadRow(r: Row): Lead {
  return {
    id: String(r.id),
    ownerName: String(r.owner_name),
    farmName: String(r.farm_name),
    city: String(r.city || ''),
    province: String(r.province || ''),
    phone: String(r.phone || ''),
    email: String(r.email || ''),
    areaM2: toNum(r.area_m2, 0),
    pondCount: toNum(r.pond_count, 1),
    primarySpecies: String(r.primary_species || 'Nila') as FishSpecies,
    stage: String(r.stage || 'lead_baru') as Lead['stage'],
    picName: String(r.pic_name || 'Belum Ditentukan'),
    nextFollowUpDate: String(r.next_follow_up_date || ''),
    issuedPartnerToken: r.issued_partner_token ? String(r.issued_partner_token) : undefined,
    notes: Array.isArray(r.notes) ? (r.notes as string[]) : [],
  };
}

export function mapEscalationRow(r: Row): EscalationTicket {
  return {
    id: String(r.id),
    orderId: r.order_id ? String(r.order_id) : null,
    title: String(r.title),
    category: String(r.category),
    priority: String(r.priority || 'Sedang'),
    status: String(r.status || 'Terbuka'),
    parties: String(r.parties),
    farmLocation: String(r.farm_location),
    description: String(r.description),
    slaDeadline: String(r.sla_deadline),
    resolutionNote: r.resolution_note ? String(r.resolution_note) : null,
    createdAt: toIsoString(r.created_at),
    resolvedAt: r.resolved_at ? toIsoString(r.resolved_at) : null,
  };
}
