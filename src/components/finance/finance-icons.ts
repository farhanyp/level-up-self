import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Banknote,
  Landmark,
  PiggyBank,
  Smartphone,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import type {
  TransactionTypeValue,
  WalletTypeValue,
} from "@/lib/finance-schemas";

export const WALLET_TYPE_ICONS: Record<WalletTypeValue, LucideIcon> = {
  CASH: Banknote,
  BANK: Landmark,
  E_WALLET: Smartphone,
  BUDGET_ENVELOPE: Wallet,
  SAVINGS: PiggyBank,
};

export const TRANSACTION_TYPE_ICONS: Record<TransactionTypeValue, LucideIcon> = {
  INCOME: ArrowDownLeft,
  EXPENSE: ArrowUpRight,
  TRANSFER: ArrowLeftRight,
};
