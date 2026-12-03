import React, { useState, useEffect } from 'react';
import { Modal, Input, message, Button, Typography, Space, Alert } from 'antd';
import { CopyOutlined, CheckCircleOutlined } from '@ant-design/icons';
import { NeedsSudoPassword, SetSudoPassword, CheckSudoersStatus, SetupSudoers } from '../wailsjs/go/main/App';

const { Text, Paragraph } = Typography;

interface SudoModalProps {
  onSuccess: () => void;
}

const SudoModal: React.FC<SudoModalProps> = ({ onSuccess }) => {
  const [visible, setVisible] = useState(false);
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showSetup, setShowSetup] = useState(false);
  const [sudoersCommand, setSudoersCommand] = useState('');
  const [copied, setCopied] = useState(false);
  const [setupLoading, setSetupLoading] = useState(false);

  useEffect(() => {
    NeedsSudoPassword().then((needs) => {
      if (needs) {
        CheckSudoersStatus().then((status) => {
          setSudoersCommand(status.command);
          setVisible(true);
        });
      } else {
        onSuccess();
      }
    });
  }, [onSuccess]);

  const handleOk = async () => {
    if (!password) {
      message.error('请输入sudo密码');
      return;
    }

    setLoading(true);
    try {
      await SetSudoPassword(password);
      setVisible(false);
      onSuccess();
    } catch {
      message.error('sudo密码不正确，请重新输入');
    } finally {
      setLoading(false);
    }
  };

  // 一键配置：弹出系统管理员授权框，失败时回退到手动配置
  const handleSetup = async () => {
    setSetupLoading(true);
    try {
      await SetupSudoers();
      message.success('配置成功！已启用免密码模式');
      setVisible(false);
      onSuccess();
    } catch (err) {
      const msg = String(err);
      if (msg.includes('已取消')) {
        message.info('已取消授权');
      } else {
        message.warning('自动配置失败，请手动配置');
        setShowSetup(true);
      }
    } finally {
      setSetupLoading(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(sudoersCommand);
    setCopied(true);
    message.success('已复制到剪贴板');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCheckConfig = async () => {
    const status = await CheckSudoersStatus();
    if (status.configured) {
      message.success('配置成功！已启用免密码模式');
      setVisible(false);
      onSuccess();
    } else {
      message.warning('未检测到配置，请确保已在终端执行命令');
    }
  };

  return (
    <Modal
      title="需要sudo权限"
      open={visible}
      onOk={showSetup ? handleCheckConfig : handleOk}
      closable={false}
      maskClosable={false}
      confirmLoading={loading}
      okText={showSetup ? '检查配置' : '确定'}
      cancelButtonProps={{ style: { display: 'none' } }}
      width={520}
      footer={
        <Space>
          {showSetup ? (
            <Button onClick={() => setShowSetup(false)}>返回密码输入</Button>
          ) : (
            <Button loading={setupLoading} onClick={handleSetup}>
              一键配置免密码
            </Button>
          )}
          <Button type="primary" loading={loading} onClick={showSetup ? handleCheckConfig : handleOk}>
            {showSetup ? '检查配置' : '确定'}
          </Button>
        </Space>
      }
    >
      {!showSetup ? (
        <>
          <p style={{ marginBottom: 16 }}>修改hosts文件需要sudo密码，请输入：</p>
          <Input.Password
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="请输入sudo密码"
            onPressEnter={handleOk}
          />
          <p style={{ marginTop: 12, color: '#888', fontSize: 12 }}>
            提示：点击下方"一键配置免密码"，在系统弹窗中输入一次密码，以后启动无需再输入
          </p>
        </>
      ) : (
        <>
          <Alert
            message="一次性配置，永久免密码"
            description="在终端执行以下命令后，以后启动应用将无需输入密码"
            type="info"
            showIcon
            style={{ marginBottom: 16 }}
          />
          <div style={{ background: '#f5f5f5', padding: 12, borderRadius: 4, marginBottom: 16 }}>
            <Paragraph copyable={false} style={{ marginBottom: 8 }}>
              <Text code style={{ fontSize: 12, wordBreak: 'break-all' }}>
                {sudoersCommand}
              </Text>
            </Paragraph>
            <Button
              icon={copied ? <CheckCircleOutlined /> : <CopyOutlined />}
              onClick={handleCopy}
              type={copied ? 'primary' : 'default'}
            >
              {copied ? '已复制' : '复制命令'}
            </Button>
          </div>
          <Alert
            message="操作步骤"
            description={
              <ol style={{ margin: 0, paddingLeft: 20 }}>
                <li>复制上方命令</li>
                <li>打开终端 (Terminal)</li>
                <li>粘贴并执行命令，输入密码确认</li>
                <li>返回此处点击"检查配置"</li>
              </ol>
            }
            type="warning"
            showIcon
          />
        </>
      )}
    </Modal>
  );
};

export default SudoModal;
