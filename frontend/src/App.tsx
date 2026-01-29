import { useState, useEffect, useCallback } from 'react';
import { Layout, Menu, Switch, Button, Affix, Popconfirm, ConfigProvider } from 'antd';
import {
  EditFilled,
  DeleteFilled,
  GithubOutlined,
  PlusOutlined,
  LockOutlined,
} from '@ant-design/icons';
import CodeMirror from '@uiw/react-codemirror';
import { vscodeDark } from '@uiw/codemirror-theme-vscode';
import zhCN from 'antd/locale/zh_CN';

import FormModal from './components/FormModal';
import SudoModal from './components/SudoModal';
import {
  GetConfig,
  GetHosts,
  AddConfig,
  UpdateConfig,
  DelConfig,
  Config,
} from './wailsjs/go/main/App';

const { Content, Sider } = Layout;

interface HostsConfig extends Config {
  id: string;
  hosts: string;
  name: string;
  ip: string;
  status: string;
}

const initHosts: HostsConfig = {
  id: '',
  hosts: '获取数据中……',
  name: '系统hosts',
  ip: '',
  status: 'on',
};

function App() {
  const [sudoReady, setSudoReady] = useState(false);
  const [temp, setTemp] = useState<HostsConfig>(initHosts);
  const [config, setConfig] = useState<HostsConfig[]>([]);
  const [visible, setVisible] = useState(false);
  const [actionType, setActionType] = useState('添加');
  const [selectedKey, setSelectedKey] = useState('0');

  const loadData = useCallback(async () => {
    try {
      const [configData, hostsData] = await Promise.all([GetConfig(), GetHosts()]);
      setConfig(configData as HostsConfig[] || []);
      setTemp({
        id: '',
        hosts: hostsData || '',
        name: '系统hosts',
        ip: '',
        status: 'on',
      });
    } catch (error) {
      console.error('Failed to load data:', error);
    }
  }, []);

  useEffect(() => {
    if (sudoReady) {
      loadData();
    }
  }, [sudoReady, loadData]);

  const menuStyle = {
    margin: '0 5px',
  };

  const isReadOnly = temp.name === '系统hosts' || Boolean(temp.ip && temp.ip.indexOf('http') >= 0);

  const menuSelect = async (obj: { key: string }) => {
    setSelectedKey(obj.key);
    if (parseInt(obj.key) > 0) {
      setTemp(config[parseInt(obj.key) - 1]);
    } else {
      const hostsData = await GetHosts();
      setTemp({
        id: '',
        hosts: hostsData || '',
        name: '系统hosts',
        ip: '',
        status: 'on',
      });
    }
  };

  const menuDelete = async (index: number) => {
    const item = config[index];
    await DelConfig(item.id);
    const newConfig = [...config];
    newConfig.splice(index, 1);
    setConfig(newConfig);
    setSelectedKey('0');
    const hostsData = await GetHosts();
    setTemp({
      id: '',
      hosts: hostsData || '',
      name: '系统hosts',
      ip: '',
      status: 'on',
    });
  };

  const switchChange = async (index: number) => {
    const item = { ...config[index] };
    item.status = item.status === 'on' ? 'off' : 'on';
    await UpdateConfig(item);
    const newConfig = [...config];
    newConfig[index] = item;
    setConfig(newConfig);
    if (temp.id === item.id) {
      setTemp(item);
    }
  };

  const menuUpdate = (index: number) => {
    setSelectedKey(String(index + 1));
    setTemp(config[index]);
    setVisible(true);
    setActionType('修改');
  };

  const onEdit = async (values: { name: string; ip: string }, type: string) => {
    if (!values.name) {
      return;
    }

    if (type === '添加') {
      const newItem: HostsConfig = {
        ip: values.ip || '',
        name: values.name,
        hosts: '# ' + values.name,
        status: 'on',
        id: new Date().getTime() + '',
      };

      if (values.ip && values.ip.indexOf('http') >= 0) {
        try {
          const response = await fetch(values.ip);
          newItem.hosts = '## ' + values.name + '\n' + (await response.text());
        } catch (error) {
          console.error('Failed to fetch hosts from URL:', error);
        }
      }

      await AddConfig(newItem);
      setConfig([...config, newItem]);
      setTemp(newItem);
      setSelectedKey(String(config.length + 1));
    } else if (type === '修改') {
      const updatedTemp = { ...temp, ip: values.ip || '', name: values.name };

      if (values.ip && values.ip.indexOf('http') >= 0) {
        try {
          const response = await fetch(values.ip);
          updatedTemp.hosts = '## ' + values.name + '\n' + (await response.text());
        } catch (error) {
          console.error('Failed to fetch hosts from URL:', error);
        }
      }

      await UpdateConfig(updatedTemp);
      const newConfig = config.map((c) => (c.id === updatedTemp.id ? updatedTemp : c));
      setConfig(newConfig);
      setTemp(updatedTemp);
    }

    setVisible(false);
  };

  const onCodeChange = useCallback(async (value: string) => {
    if (temp.id && temp.name !== '系统hosts') {
      const updatedTemp = { ...temp, hosts: value };
      setTemp(updatedTemp);
      await UpdateConfig(updatedTemp);
      setConfig(prevConfig => prevConfig.map((c) => (c.id === updatedTemp.id ? updatedTemp : c)));
    }
  }, [temp]);

  const menuItems = [
    {
      key: '0',
      icon: <LockOutlined />,
      label: (
        <span
          style={{
            overflow: 'hidden',
            float: 'left',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          系统hosts
        </span>
      ),
    },
    ...config.map((item, index) => ({
      key: String(index + 1),
      label: (
        <>
          <span
            style={{
              overflow: 'hidden',
              float: 'left',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              maxWidth: '100px',
            }}
          >
            {item.name}
          </span>
          <span style={{ float: 'right' }}>
            <Switch
              checkedChildren="开启"
              unCheckedChildren="关闭"
              checked={item.status === 'on'}
              size="small"
              style={menuStyle}
              className="operate"
              onChange={(_, e) => {
                e.stopPropagation();
                switchChange(index);
              }}
            />
            <EditFilled
              title="修改"
              style={menuStyle}
              className="operate hide"
              onClick={(e) => {
                e.stopPropagation();
                menuUpdate(index);
              }}
            />
            <Popconfirm
              title={'确定删除: ' + item.name + '?'}
              onConfirm={(e) => {
                e?.stopPropagation();
                menuDelete(index);
              }}
              onCancel={(e) => e?.stopPropagation()}
              okText="确定"
              cancelText="取消"
            >
              <DeleteFilled
                title="删除"
                style={menuStyle}
                className="operate hide"
                onClick={(e) => e.stopPropagation()}
              />
            </Popconfirm>
          </span>
        </>
      ),
    })),
  ];

  if (!sudoReady) {
    return <SudoModal onSuccess={() => setSudoReady(true)} />;
  }

  return (
    <ConfigProvider locale={zhCN}>
      <Layout style={{ height: '100%' }}>
        <Sider width={250} style={{ overflowY: 'auto' }}>
          <Menu
            theme="dark"
            mode="inline"
            selectedKeys={[selectedKey]}
            style={{ margin: '0 0 30px 0' }}
            className="menu"
            onSelect={menuSelect}
            items={menuItems}
          />

          <Affix
            style={{ textAlign: 'center', display: 'block' }}
            offsetBottom={10}
          >
            <div>
              <Button
                type="primary"
                icon={<PlusOutlined />}
                onClick={() => {
                  setVisible(true);
                  setActionType('添加');
                }}
              >
                添加
              </Button>

              <FormModal
                visible={visible}
                onCreate={onEdit}
                onNo={() => setVisible(false)}
                checkName={(name, type) => {
                  const rs = config.filter((item) => item.name === name);
                  if (rs.length === 1 && type === '修改') {
                    if (temp.hosts === rs[0].hosts) {
                      return false;
                    }
                  }
                  return rs.length > 0;
                }}
                type={actionType}
                editValue={{ name: temp.name, ip: temp.ip }}
              />

              <a
                href="https://github.com/xuzhenjun130/hostsSwitchHelper-go"
                target="_blank"
                rel="noopener noreferrer"
              >
                <Button type="default" icon={<GithubOutlined />}>
                  关于
                </Button>
              </a>
            </div>
          </Affix>
        </Sider>
        <Layout style={{ margin: 0, padding: 0, height: '100%' }}>
          <Content>
            <CodeMirror
              value={temp.hosts}
              height="100%"
              theme={vscodeDark}
              readOnly={isReadOnly}
              onChange={onCodeChange}
              style={{ height: '100%' }}
            />
          </Content>
        </Layout>
      </Layout>
    </ConfigProvider>
  );
}

export default App;
