// Wails runtime bindings - 这些会在 wails dev/build 时自动生成
// 这里提供类型定义供开发时使用

export interface Config {
  id: string;
  hosts: string;
  name: string;
  status: string;
  ip?: string;
}

// Go 后端方法绑定
export function GetConfig(): Promise<Config[]> {
  return (window as any).go.main.App.GetConfig();
}

export function GetHosts(): Promise<string> {
  return (window as any).go.main.App.GetHosts();
}

export function AddConfig(config: Config): Promise<void> {
  return (window as any).go.main.App.AddConfig(config);
}

export function UpdateConfig(config: Config): Promise<void> {
  return (window as any).go.main.App.UpdateConfig(config);
}

export function DelConfig(id: string): Promise<void> {
  return (window as any).go.main.App.DelConfig(id);
}

export function NeedsSudoPassword(): Promise<boolean> {
  return (window as any).go.main.App.NeedsSudoPassword();
}

export function SetSudoPassword(pwd: string): Promise<void> {
  return (window as any).go.main.App.SetSudoPassword(pwd);
}

export interface SudoersStatus {
  configured: boolean;
  command: string;
}

export function CheckSudoersStatus(): Promise<SudoersStatus> {
  return (window as any).go.main.App.CheckSudoersStatus();
}

export function GetSudoersCommand(): Promise<string> {
  return (window as any).go.main.App.GetSudoersCommand();
}

export function SetupSudoers(): Promise<void> {
  return (window as any).go.main.App.SetupSudoers();
}
