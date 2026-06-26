export interface ModelInfo {
  features: string[];
  classes: string[];
  acc_train: number;
  acc_test: number;
  err_train: number;
  err_test: number;
  cv_mean: number;
  cv_std: number;
  balanced_acc: number;
  auc_moyen: number;
}
