package main

import (
	"context"
	"encoding/json"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"

	log "github.com/sirupsen/logrus"
)

// Config hosts配置结构体
type Config struct {
	Id     string `json:"id"`
	Hosts  string `json:"hosts"`
	Name   string `json:"name"`
	Status string `json:"status"`
	IP     string `json:"ip,omitempty"`
}

// App 应用结构体，包含所有绑定到前端的方法
type App struct {
	ctx            context.Context
	sudoPwd        string
	sudoConfigured bool
}

// NewApp 创建新的App实例
func NewApp() *App {
	return &App{}
}

// startup 应用启动时调用
func (a *App) startup(ctx context.Context) {
	a.ctx = ctx

	// 配置日志
	homeDir, _ := os.UserHomeDir()
	appDir := filepath.Join(homeDir, ".host")
	os.MkdirAll(appDir, os.ModePerm)

	logFile, _ := os.OpenFile(filepath.Join(appDir, "run.log"), os.O_APPEND|os.O_WRONLY|os.O_CREATE, 0755)
	log.SetFormatter(&log.JSONFormatter{})
	log.SetOutput(logFile)
	log.SetLevel(log.DebugLevel)

	// 检查是否已配置 sudoers 免密码
	if runtime.GOOS != "windows" {
		a.sudoConfigured = a.checkSudoersConfigured()
	}
}

// shutdown 应用关闭时调用
func (a *App) shutdown(ctx context.Context) {
	// 清理资源
}

// SetSudoPassword 设置sudo密码（非Windows系统需要）
func (a *App) SetSudoPassword(pwd string) error {
	if runtime.GOOS == "windows" {
		return nil
	}

	// 验证密码
	cmd := "echo '" + pwd + "' | sudo -S ls"
	_, err := exec.Command("bash", "-c", cmd).Output()
	if err != nil {
		return fmt.Errorf("sudo密码不正确")
	}
	a.sudoPwd = pwd
	return nil
}

// NeedsSudoPassword 检查是否需要sudo密码
func (a *App) NeedsSudoPassword() bool {
	if runtime.GOOS == "windows" {
		return false
	}
	return !a.sudoConfigured
}

// checkSudoersConfigured 检查是否已配置 sudoers 免密码
func (a *App) checkSudoersConfigured() bool {
	hostsPath := a.getHostsPath()
	testCmd := fmt.Sprintf("sudo -n cp /dev/null /dev/null && sudo -n test -w %s 2>/dev/null || sudo -n cp %s %s 2>/dev/null", hostsPath, hostsPath, hostsPath)
	err := exec.Command("bash", "-c", testCmd).Run()
	return err == nil
}

// GetSudoersCommand 获取配置 sudoers 的命令
func (a *App) GetSudoersCommand() string {
	user := os.Getenv("USER")
	if user == "" {
		user = "YOUR_USERNAME"
	}
	hostsPath := a.getHostsPath()
	return fmt.Sprintf(`echo '%s ALL=(ALL) NOPASSWD: /bin/cp * %s' | sudo tee /etc/sudoers.d/hosts-helper`, user, hostsPath)
}

// CheckSudoersStatus 检查 sudoers 配置状态
func (a *App) CheckSudoersStatus() map[string]interface{} {
	configured := a.checkSudoersConfigured()
	a.sudoConfigured = configured
	return map[string]interface{}{
		"configured": configured,
		"command":    a.GetSudoersCommand(),
	}
}

// GetConfig 获取所有hosts配置
func (a *App) GetConfig() []Config {
	var config []Config
	filePtr, err := os.Open(a.getRealPath("config.json"))
	if err != nil {
		log.Error("读取配置文件 config.json 失败:" + err.Error())
		return []Config{}
	}
	defer filePtr.Close()

	decoder := json.NewDecoder(filePtr)
	err = decoder.Decode(&config)
	if err != nil {
		log.Error("config.json 解码失败:" + err.Error())
		return []Config{}
	}
	return config
}

// GetHosts 获取系统hosts文件内容
func (a *App) GetHosts() string {
	hostsPath := a.getHostsPath()
	content, err := os.ReadFile(hostsPath)
	if err != nil {
		log.Error("读取hosts失败:" + hostsPath + "|" + err.Error())
		return ""
	}
	return string(content)
}

// AddConfig 添加新配置
func (a *App) AddConfig(config Config) error {
	configs := a.GetConfig()
	configs = append(configs, config)
	return a.saveConfig(configs)
}

// UpdateConfig 更新配置
func (a *App) UpdateConfig(config Config) error {
	configs := a.GetConfig()
	for i, s := range configs {
		if s.Id == config.Id {
			configs[i] = config
		}
	}
	return a.saveConfig(configs)
}

// DelConfig 删除配置
func (a *App) DelConfig(id string) error {
	configs := a.GetConfig()
	for i, s := range configs {
		if s.Id == id {
			configs = append(configs[:i], configs[i+1:]...)
			break
		}
	}
	return a.saveConfig(configs)
}

// getHostsPath 获取hosts文件路径
func (a *App) getHostsPath() string {
	dir := "/etc/hosts"
	if runtime.GOOS == "windows" {
		dir = os.Getenv("windir")
		dir = filepath.Join(dir, "system32", "drivers", "etc", "hosts")
	}
	return dir
}

// getRealPath 获取配置文件的真实路径
func (a *App) getRealPath(fileName string) string {
	homeDir, _ := os.UserHomeDir()
	appDir := filepath.Join(homeDir, ".host")
	os.MkdirAll(appDir, os.ModePerm)
	return filepath.Join(appDir, fileName)
}

// saveConfig 保存配置
func (a *App) saveConfig(configs []Config) error {
	// 修改系统hosts文件
	hosts := ""
	hostsPath := a.getHostsPath()
	for i := 0; i < len(configs); i++ {
		if configs[i].Status == "on" {
			hosts += configs[i].Hosts + "\n"
		}
	}

	if runtime.GOOS == "windows" {
		err := os.WriteFile(hostsPath, []byte(hosts), 0644)
		if err != nil {
			log.Error("保存hosts文件失败:" + err.Error())
			return err
		}
	} else {
		tmpFile := a.getRealPath("tmp.log")
		os.WriteFile(tmpFile, []byte(hosts), 0644)
		var cmd string
		if a.sudoConfigured {
			cmd = "sudo -n cp '" + tmpFile + "' " + hostsPath
		} else {
			cmd = "echo '" + a.sudoPwd + "' | sudo -S cp '" + tmpFile + "' " + hostsPath
		}
		err := exec.Command("bash", "-c", cmd).Run()
		if err != nil {
			log.Error("保存hosts文件失败:" + err.Error())
			return err
		}
	}

	// 修改配置文件
	filePtr, err := os.OpenFile(a.getRealPath("config.json"), os.O_WRONLY|os.O_TRUNC|os.O_CREATE, 0644)
	if err != nil {
		log.Error("读取配置文件 config.json 失败:" + err.Error())
		return err
	}
	defer filePtr.Close()

	encoder := json.NewEncoder(filePtr)
	return encoder.Encode(configs)
}
