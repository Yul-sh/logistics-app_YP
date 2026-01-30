import React, { useEffect, useState } from 'react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import './App.css';

function Dashboard({ user, onLogout }) {
  const [orders, setOrders] = useState([]);
  const [vehicles, setVehicles] = useState([]); // Add vehicles state
  const [vehicleSearch, setVehicleSearch] = useState('');
  const [selectedVehicle, setSelectedVehicle] = useState(null); // Selected vehicle for details view
  const [activeVehicles, setActiveVehicles] = useState(0);
  const [activeOrders, setActiveOrders] = useState(0);
  
  // Orders view state
  const [orderSearch, setOrderSearch] = useState('');
  const [orderTab, setOrderTab] = useState('Все');
  
  // Users view state
  const [users, setUsers] = useState([]);
  const [userFilter, setUserFilter] = useState('Все');
  const [userSearch, setUserSearch] = useState('');

  // Drivers view state
  const [drivers, setDrivers] = useState([]);
  const [driverSearch, setDriverSearch] = useState('');

  // Clients view state
  const [clients, setClients] = useState([]);
  const [clientSearch, setClientSearch] = useState('');

  // Routes view state
  const [activeRoutes, setActiveRoutes] = useState([]);
  const [routeSearch, setRouteSearch] = useState('');

  // Races view state
  const [raceSearch, setRaceSearch] = useState('');
  const [races, setRaces] = useState([]);

  const [view, setView] = useState('dashboard'); // Default view
  const [error, setError] = useState(null);

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalType, setModalType] = useState(null); // 'driver' or 'vehicle'
  const [formData, setFormData] = useState({});

  const openModal = (type, data = {}) => {
    setModalType(type);
    setFormData(data);
    setIsModalOpen(true);

    // Fetch clients if opening order modal and clients are empty
    if (type === 'order' && clients.length === 0) {
        fetch('http://localhost:5000/api/clients')
        .then(res => res.json())
        .then(data => setClients(data))
        .catch(err => console.error(err));
    }

    if (type === 'race_create' || type === 'race_edit') {
        if (activeRoutes.length === 0) {
            fetch('http://localhost:5000/api/routes')
            .then(res => res.json())
            .then(data => {
                const formatted = data.map(r => ({
                    ...r,
                    distance: r.distance_km,
                    time: r.estimated_time
                }));
                setActiveRoutes(formatted);
            });
        }
        if (drivers.length === 0) fetch('http://localhost:5000/api/drivers').then(res=>res.json()).then(setDrivers);
        if (vehicles.length === 0) fetch('http://localhost:5000/api/vehicles').then(res=>res.json()).then(setVehicles);
    }
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setModalType(null);
    setFormData({});
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    let endpoint;
    let method = 'POST';
    
    if (modalType === 'driver') {
        endpoint = '/api/drivers';
        if (formData.driver_id) {
            endpoint += `/${formData.driver_id}`;
            method = 'PUT';
        }
    }
    else if (modalType === 'vehicle') {
        endpoint = '/api/vehicles';
        if (formData.vehicle_id) {
            endpoint += `/${formData.vehicle_id}`;
            method = 'PUT';
        }
    }
    else if (modalType === 'user') {
        endpoint = '/api/users';
        if (formData.user_id) {
            endpoint += `/${formData.user_id}`;
            method = 'PUT';
        }
    }
    else if (modalType === 'client') {
        endpoint = '/api/clients';
        if (formData.client_id) {
            endpoint += `/${formData.client_id}`;
            method = 'PUT';
        }
    }
    else if (modalType === 'order') {
        endpoint = '/api/orders';
        if (formData.order_id) {
            endpoint += `/${formData.order_id}`;
            method = 'PUT';
        }
    }
    else if (modalType === 'route_create') {
        endpoint = '/api/routes';
        method = 'POST';
    }
    else if (modalType === 'route_edit') {
        endpoint = `/api/routes/${formData.id}`;
        method = 'PUT';
    }
    else if (modalType === 'race_create') {
        endpoint = '/api/races';
        method = 'POST';
    }
    else if (modalType === 'race_edit') {
        endpoint = `/api/races/${formData.id}`;
        method = 'PUT';
    }
    
    // Mock removed, using real backend

    fetch(`http://localhost:5000${endpoint}`, {
      method: method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(formData)
    })
    .then(res => {
      if (!res.ok) throw new Error('Ошибка при сохранении');
      return res.json();
    })
    .then(data => {
      alert('Успешно сохранено!');
      closeModal();
      // Refresh data
      if (modalType === 'driver') {
        fetch('http://localhost:5000/api/drivers').then(res=>res.json()).then(setDrivers);
      } else if (modalType === 'vehicle') {
        fetch('http://localhost:5000/api/vehicles').then(res=>res.json()).then(setVehicles);
      } else if (modalType === 'user') {
        fetch('http://localhost:5000/api/users').then(res=>res.json()).then(setUsers);
      } else if (modalType === 'client') {
        fetch('http://localhost:5000/api/clients').then(res=>res.json()).then(setClients);
      } else if (modalType === 'order') {
        fetch('http://localhost:5000/api/orders').then(res=>res.json()).then(setOrders);
      } else if (modalType === 'route_create' || modalType === 'route_edit') {
        fetch('http://localhost:5000/api/routes')
        .then(res => res.json())
        .then(data => {
            const formatted = data.map(r => ({
                ...r,
                distance: r.distance_km,
                time: r.estimated_time
            }));
            setActiveRoutes(formatted);
        })
        .catch(err => console.error(err));
      } else if (modalType === 'race_create' || modalType === 'race_edit') {
        fetch('http://localhost:5000/api/races').then(res=>res.json()).then(setRaces);
        // Also refresh routes to update status
        fetch('http://localhost:5000/api/routes')
        .then(res => res.json())
        .then(data => {
            const formatted = data.map(r => ({
                ...r,
                distance: r.distance_km,
                time: r.estimated_time
            }));
            setActiveRoutes(formatted);
        });
      }
    })
    .catch(err => alert(err.message));
  };

  const handleDelete = (type, id) => {
      if(!window.confirm('Вы уверены, что хотите удалить запись?')) return;
      
      let endpoint;
      if (type === 'client') endpoint = `/api/clients/${id}`;
      else if (type === 'driver') endpoint = `/api/drivers/${id}`;
      else if (type === 'vehicle') endpoint = `/api/vehicles/${id}`;
      else if (type === 'route') endpoint = `/api/routes/${id}`;
      else if (type === 'race') endpoint = `/api/races/${id}`;
      else if (type === 'order') endpoint = `/api/orders/${id}`;
      else if (type === 'user') endpoint = `/api/users/${id}`;
      
      if (endpoint) {
          fetch(`http://localhost:5000${endpoint}`, { method: 'DELETE' })
          .then(res => {
              if (!res.ok) throw new Error('Ошибка при удалении');
              if (type === 'client') setClients(prev => prev.filter(c => c.client_id !== id));
              if (type === 'driver') setDrivers(prev => prev.filter(d => d.driver_id !== id));
              if (type === 'vehicle') setVehicles(prev => prev.filter(v => v.vehicle_id !== id));
              if (type === 'route') setActiveRoutes(prev => prev.filter(r => r.id !== id));
              if (type === 'race') setRaces(prev => prev.filter(r => r.id !== id));
              if (type === 'order') setOrders(prev => prev.filter(o => o.order_id !== id));
              if (type === 'user') setUsers(prev => prev.filter(u => u.user_id !== id));
              
              alert('Успешно удалено');
          })
          .catch(err => alert(err.message));
      }
  };

  useEffect(() => {
    // Fetch orders
    fetch('http://localhost:5000/api/orders')
      .then(res => res.json())
      .then(data => {
        setOrders(data);

        // Calculate stats
        const inProgress = data.filter(o => o.status === 'в пути' || o.status === 'назначен' || o.status === 'создан').length;
        setActiveOrders(inProgress);
      })
      .catch(err => setError(err.message));

    // Fetch vehicles for stats
    fetch('http://localhost:5000/api/vehicles')
      .then(res => res.json())
      .then(data => {
        setVehicles(data);
        const active = data.filter(v => v.status === 'в рейсе' || v.status === 'свободен').length;
        setActiveVehicles(active);
      })
      .catch(err => console.error(err));
      
  }, []);

  useEffect(() => {
    if (view === 'users') {
        fetch('http://localhost:5000/api/users')
        .then(res => res.json())
        .then(data => setUsers(data))
        .catch(err => console.error(err));
    }

    if (view === 'drivers') {
        fetch('http://localhost:5000/api/drivers')
        .then(res => res.json())
        .then(data => setDrivers(data))
        .catch(err => console.error(err));
    }

    if (view === 'clients') {
        fetch('http://localhost:5000/api/clients')
        .then(res => res.json())
        .then(data => setClients(data))
        .catch(err => console.error(err));
    }

    if (view === 'routes') {
        fetch('http://localhost:5000/api/routes')
        .then(res => res.json())
        .then(data => {
            const formatted = data.map(r => ({
                ...r,
                distance: r.distance_km,
                time: r.estimated_time
            }));
            setActiveRoutes(formatted);
        })
        .catch(err => console.error(err));
    }

    if (view === 'races') {
        fetch('http://localhost:5000/api/races')
        .then(res => res.json())
        .then(setRaces)
        .catch(err => console.error(err));
    }
  }, [view]);

  const menuItems = [
    { id: 'dashboard', label: 'Панель управления', icon: '📊' },
    
    // Admin only: Users
    ...(user?.role && user.role.toLowerCase() === 'администратор' ? [
        { id: 'users', label: 'Пользователи', icon: '👤' }
    ] : []),
    
    // Fleet: Admin, Logist (Hide for Director)
    ...(!user?.role || ['администратор', 'логист'].includes(user.role.toLowerCase()) ? [
        { id: 'fleet', label: 'Автопарк', icon: '🚛' },
    ] : []),
    
    // Admin only: Drivers & Clients
    ...(user?.role && user.role.toLowerCase() === 'администратор' ? [
        { id: 'drivers', label: 'Водители', icon: '👨‍✈️' },
        { id: 'clients', label: 'Клиенты', icon: '🏢' }
    ] : []),
    
    { id: 'orders', label: 'Заказы', icon: '📦' },

    // Routes: Admin, Logist (Hide for Director)
    ...(!user?.role || ['администратор', 'логист'].includes(user.role.toLowerCase()) ? [
        { id: 'routes', label: 'Маршруты', icon: '📍' },
    ] : []),
    
    // Races: Logist, Director
    ...(user?.role && ['логист', 'руководитель'].includes(user.role.toLowerCase()) ? [
        { id: 'races', label: 'Рейсы', icon: '🏁' }
    ] : []),
    
    { id: 'reports', label: 'Отчёты', icon: '📊' },
  ];

  // Reset selected vehicle when view changes
  useEffect(() => {
    setSelectedVehicle(null);
  }, [view]);

  // Helper for status colors
  const getStatusClass = (status) => {
    switch(status?.toLowerCase()) {
      case 'в пути': return 'status-in-progress';
      case 'загрузка': return 'status-loading';
      case 'ожидает': return 'status-pending'; // mapped from 'создан' or 'назначен' maybe
      case 'выполнен': 
      case 'доставлен': return 'status-completed';
      default: return 'status-default';
    }
  };

  // Filter users
  const filteredUsers = users.filter(u => {
      const matchesSearch = (u.full_name && u.full_name.toLowerCase().includes(userSearch.toLowerCase())) || 
                            (u.login && u.login.toLowerCase().includes(userSearch.toLowerCase()));
      
      if (!matchesSearch) return false;

      if (userFilter === 'Все') return true;
      if (userFilter === 'Админы') return u.role.toLowerCase() === 'администратор';
      if (userFilter === 'Руководители') return u.role.toLowerCase() === 'руководитель';
      if (userFilter === 'Логисты') return u.role.toLowerCase() === 'логист';
      return true;
  });

  // Filter vehicles
  const filteredVehicles = vehicles.filter(v => {
    const search = vehicleSearch.toLowerCase();
    return (
      (v.brand && v.brand.toLowerCase().includes(search)) ||
      (v.model && v.model.toLowerCase().includes(search)) ||
      (v.license_plate && v.license_plate.toLowerCase().includes(search))
    );
  });

  // Filter drivers
  const filteredDrivers = drivers.filter(d => {
    const search = driverSearch.toLowerCase();
    return (
        (d.full_name && d.full_name.toLowerCase().includes(search)) ||
        (d.phone && d.phone.toLowerCase().includes(search))
    );
  });

  // Filter clients
  const filteredClients = clients.filter(c => {
    const search = clientSearch.toLowerCase();
    return (
        (c.name && c.name.toLowerCase().includes(search)) ||
        (c.phone && c.phone.toLowerCase().includes(search))
    );
  });

  // Helper to generate mock email if not present
  const getEmail = (u) => {
     if (!u) return 'user@avtolog.ru';
     // Mocking based on login for demo visual consistency
     if (u.login === 'admin' || (u.role && u.role.toLowerCase() === 'администратор')) return 'ivanov@gmail.com'; 
     if (u.login === 'logist' || (u.role && u.role.toLowerCase() === 'логист')) return 'petr@gmail.com';
     if (u.login === 'director' || (u.role && u.role.toLowerCase() === 'руководитель')) return 'director@avtolog.ru';
     return u.login ? `${u.login}@avtolog.ru` : 'user@avtolog.ru';
  };

  const getPasswordDisplay = (u) => {
      // Mocking passwords for demo visual
      if (u.login === 'admin') return 'ivan234';
      if (u.login === 'logist') return 'petr0vi4';
      if (u.login === 'director') return 'director123';
      return '******';
  };

  const getRoleDisplay = (role) => {
      if (role.toLowerCase() === 'администратор') return 'Администратор';
      if (role.toLowerCase() === 'логист') return 'Логист';
      if (role.toLowerCase() === 'руководитель') return 'Руководитель';
      return role;
  }

  // Filter orders
  const filteredOrders = orders.filter(order => {
    // Search filter
    const matchesSearch = 
      (order.order_id?.toString().includes(orderSearch)) ||
      (order.client_name?.toLowerCase().includes(orderSearch.toLowerCase())) ||
      (order.route_from?.toLowerCase().includes(orderSearch.toLowerCase())) ||
      (order.route_to?.toLowerCase().includes(orderSearch.toLowerCase()));

    // Tab filter
    let matchesTab = true;
    if (orderTab === 'Активные') {
      matchesTab = ['в пути', 'загрузка', 'ожидает', 'назначен', 'создан'].includes(order.status?.toLowerCase());
    } else if (orderTab === 'Выполненные') {
      matchesTab = order.status?.toLowerCase() === 'выполнен';
    }

    return matchesSearch && matchesTab;
  });

  // Filter routes
  const filteredRoutes = activeRoutes.filter(r => {
    const search = routeSearch.toLowerCase();
    return (
        (r.name && r.name.toLowerCase().includes(search)) ||
        (r.vehicle && r.vehicle.toLowerCase().includes(search)) ||
        (r.vehicle_name && r.vehicle_name.toLowerCase().includes(search)) ||
        (r.license_plate && r.license_plate.toLowerCase().includes(search))
    );
  });

  // Filter races
  const filteredRaces = races.filter(r => {
    const search = raceSearch.toLowerCase();
    return (
        (r.driver_name && r.driver_name.toLowerCase().includes(search)) ||
        (r.vehicle_model && r.vehicle_model.toLowerCase().includes(search)) ||
        (r.license_plate && r.license_plate.toLowerCase().includes(search)) ||
        (r.order_id && r.order_id.toString().toLowerCase().includes(search))
    );
  });

  const handleAssignRace = (route) => {
    setFormData({
        planned_route_id: route.id,
        driver_id: '',
        vehicle_id: ''
    });
    setModalType('race_create');
    setIsModalOpen(true);
    
    if (drivers.length === 0) fetch('http://localhost:5000/api/drivers').then(res=>res.json()).then(setDrivers);
    if (vehicles.length === 0) fetch('http://localhost:5000/api/vehicles').then(res=>res.json()).then(setVehicles);
  };

  const toggleRoutePoint = (routeId, pointIndex) => {
    setActiveRoutes(prev => prev.map(route => {
        if (route.id === routeId) {
            const newPoints = [...route.points];
            newPoints[pointIndex] = { ...newPoints[pointIndex], completed: !newPoints[pointIndex].completed };
            
            // Also update formData if currently viewing this route in details
            if (formData.id === routeId) {
                setFormData(prevForm => ({
                    ...prevForm,
                    points: newPoints
                }));
            }
            
            return { ...route, points: newPoints };
        }
        return route;
    }));
  };

  // PDF Generation Helper
  const loadRussianFont = async (doc) => {
    try {
      const regularUrl = 'https://cdnjs.cloudflare.com/ajax/libs/pdfmake/0.1.66/fonts/Roboto/Roboto-Regular.ttf';
      const boldUrl = 'https://cdnjs.cloudflare.com/ajax/libs/pdfmake/0.1.66/fonts/Roboto/Roboto-Medium.ttf';

      const [regularRes, boldRes] = await Promise.all([
        fetch(regularUrl),
        fetch(boldUrl)
      ]);

      const [regularBlob, boldBlob] = await Promise.all([
        regularRes.blob(),
        boldRes.blob()
      ]);

      const loadFont = (blob, name, style) => {
        return new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onloadend = () => {
            const base64data = reader.result.split(',')[1];
            doc.addFileToVFS(`${name}-${style}.ttf`, base64data);
            doc.addFont(`${name}-${style}.ttf`, name, style);
            resolve();
          };
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });
      };

      await Promise.all([
        loadFont(regularBlob, 'Roboto', 'normal'),
        loadFont(boldBlob, 'Roboto', 'bold')
      ]);
      
      doc.setFont('Roboto'); // Set default font
    } catch (error) {
      console.error('Error loading font:', error);
      alert('Ошибка загрузки шрифта для PDF. Текст может отображаться некорректно.');
    }
  };

  const generateRouteSheet = async (route) => {
    const doc = new jsPDF();
    await loadRussianFont(doc);
    
    // Title
    doc.setFontSize(18);
    doc.text(`Маршрутный лист №${route.id}`, 14, 20);
    doc.setFontSize(10);
    doc.text(`Дата формирования: ${new Date().toLocaleDateString('ru-RU')}`, 14, 28);
    
    // Info Block
    doc.setDrawColor(200, 200, 200);
    doc.rect(14, 35, 182, 30);
    
    doc.setFontSize(12);
    doc.text('Информация о рейсе:', 18, 42);
    doc.setFontSize(10);
    doc.text(`Водитель: ${route.driver_name || 'Не назначен'}`, 18, 50);
    doc.text(`Транспорт: ${route.vehicle || 'Не назначен'}`, 18, 56);
    doc.text(`Плановое время: ${route.time}`, 110, 50);
    doc.text(`Дистанция: ${route.distance} км`, 110, 56);
    
    // Route Points Table
    doc.setFontSize(12);
    doc.text('Точки маршрута:', 14, 75);
    
    const pointsData = route.points.map((p, index) => [
        index + 1,
        p.name,
        p.completed ? 'Выполнено' : 'Ожидает'
    ]);
    
    autoTable(doc, {
        startY: 80,
        head: [['№', 'Адрес / Точка', 'Статус']],
        body: pointsData,
        styles: { font: 'Roboto', fontSize: 10 },
        headStyles: { fillColor: [59, 130, 246] }
    });
    
    // Orders Table
    const finalY = doc.lastAutoTable.finalY + 15;
    doc.setFontSize(12);
    doc.text('Грузовая ведомость:', 14, finalY);
    
    // Mock orders data if not fully populated
    const ordersData = route.orders.map(orderId => {
        // Find order details if available in state, else mock
        const order = orders.find(o => o.order_id === orderId) || { client_name: 'Клиент', weight_tons: '—' };
        return [
            orderId,
            order.client_name || 'Не указан',
            `${order.weight_tons || 0} т`,
            'Стандарт'
        ];
    });
    
    autoTable(doc, {
        startY: finalY + 5,
        head: [['№ Заказа', 'Клиент', 'Вес', 'Примечание']],
        body: ordersData.length > 0 ? ordersData : [['Нет заказов', '-', '-', '-']],
        styles: { font: 'Roboto', fontSize: 10 },
        headStyles: { fillColor: [16, 185, 129] }
    });
    
    // Footer
    const footerY = doc.lastAutoTable.finalY + 30;
    doc.setFontSize(10);
    doc.text('____________________ / Диспетчер', 14, footerY);
    doc.text('____________________ / Водитель', 120, footerY);
    
    doc.save(`route_sheet_${route.id}.pdf`);
  };

  const generateReport = async () => {
    const doc = new jsPDF();
    await loadRussianFont(doc);
    
    doc.setFontSize(20);
    doc.text('Отчёт о работе автопарка', 14, 20);
    doc.setFontSize(12);
    doc.text(`Период: ${new Date().toLocaleDateString('ru-RU', { month: 'long', year: 'numeric' })}`, 14, 28);
    
    // Summary
    doc.setDrawColor(229, 231, 235);
    doc.setFillColor(249, 250, 251);
    doc.rect(14, 35, 182, 40, 'FD');
    
    doc.setFontSize(14);
    doc.text('Ключевые показатели:', 18, 45);
    
    doc.setFontSize(10);
    doc.text(`Общий доход: 2.4M ₽ (+18%)`, 18, 55);
    doc.text(`Выполнено рейсов: 168 (+12%)`, 18, 62);
    doc.text(`Средняя загрузка: 87% (+5%)`, 100, 55);
    doc.text(`Активных водителей: ${drivers.length}`, 100, 62);
    
    // Revenue Table (Mock data based on chart)
    doc.setFontSize(14);
    doc.text('Финансовые показатели по месяцам:', 14, 90);
    
    const revenueData = [
        ['Август', '1.2M ₽', '120'],
        ['Сентябрь', '1.5M ₽', '135'],
        ['Октябрь', '1.8M ₽', '142'],
        ['Ноябрь', '2.1M ₽', '155'],
        ['Декабрь', '2.5M ₽', '180'],
        ['Январь', '2.4M ₽', '168'],
    ];
    
    autoTable(doc, {
        startY: 95,
        head: [['Месяц', 'Доход', 'Кол-во заказов']],
        body: revenueData,
        styles: { font: 'Roboto', fontSize: 10 },
        headStyles: { fillColor: [31, 41, 55] }
    });
    
    // Vehicle Usage
    const finalY = doc.lastAutoTable.finalY + 15;
    doc.setFontSize(14);
    doc.text('Загрузка по типам транспорта:', 14, finalY);
    
    const usageData = [
        ['КамАЗ', '28%', 'Высокая'],
        ['MAN', '17%', 'Средняя'],
        ['Volvo', '15%', 'Средняя'],
        ['ГАЗель', '18%', 'Высокая'],
        ['МАЗ', '22%', 'Высокая']
    ];
    
    autoTable(doc, {
        startY: finalY + 5,
        head: [['Марка', 'Доля в парке', 'Интенсивность']],
        body: usageData,
        styles: { font: 'Roboto', fontSize: 10 },
        headStyles: { fillColor: [59, 130, 246] }
    });
    
    doc.save('report_summary.pdf');
  };

  return (
    <div className="dashboard-container">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-header">
          <h1>АвтоЛогистика</h1>
          <p>Управление автопарком</p>
        </div>
        
        <nav className="sidebar-nav">
          {menuItems.map(item => (
            <button 
              key={item.id} 
              className={`nav-item ${view === item.id ? 'active' : ''}`}
              onClick={() => setView(item.id)}
            >
              <span className="icon">{item.icon === '88' ? <span style={{fontSize: '16px'}}>&#9636;</span> : item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="user-profile">
            <div className="avatar">
                {user?.role && user.role.toLowerCase() === 'логист' ? 'ЛО' : 
                 user?.role && user.role.toLowerCase() === 'руководитель' ? 'РУ' : 'АД'}
            </div>
            <div className="user-details">
              <span className="user-name">
                  {user?.name || 'Пользователь'} ({user?.role || '...'})
              </span>
              <span className="user-email">
                  {getEmail(user)}
              </span>
            </div>
          </div>
          <button onClick={onLogout} className="sidebar-logout">
             ↪ Выход
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="main-content">
        <header className="top-bar">
          <div className="date-display">
            {new Date().toLocaleDateString('ru-RU', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </div>
        </header>

        <div className="content-area">
          {view === 'dashboard' && (
            <>
              <div className="page-header">
                <h2>Панель управления</h2>
                <p>Система управления автопарком ООО «АвтоЛогистика»</p>
              </div>

              {/* Stats Grid */}
              <div className="stats-grid">
                <div className="stat-card">
                  <div className="stat-header">
                    <span>Активный транспорт</span>
                    <span className="icon">🚛</span>
                  </div>
                  <div className="stat-value">{activeVehicles}</div>
                  <div className="stat-trend">+2 за неделю</div>
                </div>

                <div className="stat-card">
                  <div className="stat-header">
                    <span>Заказы в работе</span>
                    <span className="icon">📦</span>
                  </div>
                  <div className="stat-value">{activeOrders}</div>
                  <div className="stat-trend">+12 за сегодня</div>
                </div>

                <div className="stat-card">
                  <div className="stat-header">
                    <span>Доход за месяц</span>
                    <span className="icon">↗</span>
                  </div>
                  <div className="stat-value">2.4M ₽</div>
                  <div className="stat-trend positive">+18% к прошлому месяцу</div>
                </div>

                <div className="stat-card">
                  <div className="stat-header">
                    <span>Средняя загрузка</span>
                    <span className="icon">🕒</span>
                  </div>
                  <div className="stat-value">87%</div>
                  <div className="stat-trend">Высокая эффективность</div>
                </div>
              </div>

              {/* Recent Orders Table */}
              <div className="recent-orders-section">
                <h3>Последние заказы</h3>
                <div className="table-container">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>№ Заказа</th>
                        <th>Клиент</th>
                        <th>Маршрут</th>
                        <th>Статус</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.slice(0, 5).map(order => (
                        <tr key={order.order_id}>
                          <td>ORD-{String(order.order_id).padStart(3, '0')}</td>
                          <td>{/* In real app join clients table, mocking for now */} ООО Стройматериалы</td> 
                          <td>{order.route_from} - {order.route_to}</td>
                          <td>
                            <span className={`status-badge ${getStatusClass(order.status)}`}>
                              {order.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                      {orders.length === 0 && <tr><td colSpan="4">Нет активных заказов</td></tr>}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {view === 'users' && (
            <>
              <div className="page-header users-header">
                <div>
                    <h2>Пользователи</h2>
                    <p>Управление данными пользователей</p>
                </div>
                <button className="add-btn" onClick={() => openModal('user')}>+ Добавить пользователя</button>
              </div>

              <div className="search-row">
                   <div className="search-input-wrapper">
                     <span className="search-icon">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
                     </span>
                     <input 
                        type="text" 
                        className="search-input-custom" 
                        placeholder="Поиск по имени или логину..." 
                        value={userSearch}
                        onChange={(e) => setUserSearch(e.target.value)}
                     />
                   </div>
                   <button className="filter-btn-custom">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>
                   </button>
              </div>

              <div className="filters-bar">
                {['Все', 'Админы', 'Руководители', 'Логисты'].map(f => (
                    <button 
                        key={f} 
                        className={`filter-btn ${userFilter === f ? 'active' : ''}`}
                        onClick={() => setUserFilter(f)}
                    >
                        {f}
                    </button>
                ))}
              </div>

              <div className="table-container">
                  <table className="admin-table users-table">
                    <thead>
                      <tr>
                        <th>ФИО</th>
                        <th>Почта</th>
                        <th>Логин</th>
                        <th>Пароль</th>
                        <th>Роль</th>
                        <th>Действия</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredUsers.map(u => (
                        <tr key={u.user_id}>
                          <td><strong>{u.full_name}</strong></td>
                          <td>{getEmail(u)}</td> 
                          <td>{u.login}</td>
                          <td>{getPasswordDisplay(u)}</td>
                          <td><strong>{getRoleDisplay(u.role)}</strong></td>
                          <td>
                            <div className="action-buttons">
                                <button className="action-btn edit" title="Редактировать" onClick={() => openModal('user', u)}>✏️</button>
                                <button className="action-btn delete" title="Удалить" onClick={() => handleDelete('user', u.user_id)}>🗑️</button>
                            </div>
                          </td>
                        </tr>
                      ))}
                      {filteredUsers.length === 0 && <tr><td colSpan="6">Пользователи не найдены</td></tr>}
                    </tbody>
                  </table>
              </div>
            </>
          )}

          {view === 'fleet' && (
            <>
              {selectedVehicle ? (
                <div className="vehicle-details-container">
                    <div className="details-header">
                        <h2>Подробная информация</h2>
                        <button className="close-btn" onClick={() => setSelectedVehicle(null)}>×</button>
                    </div>

                    <div className="details-content">
                        {/* Left Column */}
                        <div className="details-left">
                            <div className="brand-header">
                                {selectedVehicle.brand} Trucks
                            </div>
                            <div className="details-image-container">
                                <span className="details-icon">🚛</span>
                            </div>
                            <div className="details-plate">
                                Регистрационный номер: {selectedVehicle.license_plate}
                            </div>
                        </div>

                        {/* Right Column */}
                        <div className="details-right">
                            <div className="info-group">
                                <h3>Основные характеристики</h3>
                                <div className="info-row">
                                    <span className="info-label">Бренд:</span>
                                    <span className="info-value">{selectedVehicle.brand}</span>
                                </div>
                                <div className="info-row">
                                    <span className="info-label">Модель:</span>
                                    <span className="info-value">{selectedVehicle.model}</span>
                                </div>
                                <div className="info-row">
                                    <span className="info-label">Год выпуска:</span>
                                    <span className="info-value">2023</span>
                                </div>
                                <div className="info-row">
                                    <span className="info-label">Грузоподъёмность:</span>
                                    <span className="info-value">{selectedVehicle.capacity_tons} тонн</span>
                                </div>
                            </div>

                            <div className="info-group">
                                <h3>Техническое обслуживание</h3>
                                <div className="info-row">
                                    <span className="info-label">Последнее ТО:</span>
                                    <span className="info-value">
                                        {selectedVehicle.last_maintenance_date ? new Date(selectedVehicle.last_maintenance_date).toLocaleDateString('ru-RU') : 'Н/Д'}
                                    </span>
                                </div>
                                <div className="info-row">
                                    <span className="info-label">Пробег:</span>
                                    <span className="info-value">{selectedVehicle.mileage} км</span>
                                </div>
                            </div>

                            <div className={`status-large-badge ${getStatusClass(selectedVehicle.status)}`}>
                                {selectedVehicle.status === 'свободен' ? 'Свободен' : 
                                 selectedVehicle.status === 'в рейсе' ? 'В рейсе' : selectedVehicle.status}
                            </div>

                            <div className="details-actions">
                                <button className="action-btn-large edit" onClick={() => openModal('vehicle', selectedVehicle)}>
                                    <span style={{marginRight: '8px'}}>✏️</span> Редактировать
                                </button>
                                <button className="action-btn-large delete" onClick={() => handleDelete('vehicle', selectedVehicle.vehicle_id)}>
                                    <span style={{marginRight: '8px'}}>🗑️</span> Удалить
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
              ) : (
                <>
                  <div className="page-header fleet-header">
                    <div>
                      <h2>Автопарк</h2>
                      <p>Управление транспортными средствами</p>
                    </div>
                    <button className="add-btn" onClick={() => openModal('vehicle')}>+ Добавить транспорт</button>
                  </div>
    
                  <div className="search-row">
                       <div className="search-input-wrapper">
                         <span className="search-icon">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
                         </span>
                         <input 
                            type="text" 
                            className="search-input-custom" 
                            placeholder="Поиск по модели или гос. номеру..." 
                            value={vehicleSearch}
                            onChange={(e) => setVehicleSearch(e.target.value)}
                         />
                       </div>
                       <button className="filter-btn-custom">
                          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>
                       </button>
                  </div>
    
                  <div className="drivers-grid">
                    {filteredVehicles.map(v => (
                      <div key={v.vehicle_id} className="driver-card">
                        <div className="driver-card-header">
                             <div className="driver-name">{v.brand} {v.model}</div>
                             <span className={`status-badge-capsule ${
                                 v.status === 'свободен' ? 'status-completed' : 
                                 v.status === 'в рейсе' ? 'status-in-progress' : 
                                 'status-loading'
                            }`}>
                                 {v.status === 'свободен' ? 'Свободен' : 
                                  v.status === 'в рейсе' ? 'В рейсе' : v.status}
                             </span>
                        </div>
                        
                        <div className="driver-info">
                            <div className="info-row">
                                <span className="info-label">Гос. номер:</span>
                                <span className="info-value link-color">{v.license_plate}</span>
                            </div>
                            <div className="info-row">
                                <span className="info-label">Грузоподъёмность:</span>
                                <span className="info-value box-value">{v.capacity_tons} т</span>
                            </div>
                            <div className="info-row">
                                <span className="info-label">Пробег:</span>
                                <span className="info-value">{v.mileage} км</span>
                            </div>
                            <div className="info-row">
                                <span className="info-label">ТО:</span>
                                <span className="info-value">{v.last_maintenance_date ? new Date(v.last_maintenance_date).toLocaleDateString('ru-RU') : 'Н/Д'}</span>
                            </div>
                        </div>

                        <div className="driver-actions-footer">
                             <button className="icon-btn edit-btn" title="Редактировать" onClick={() => openModal('vehicle', v)}>
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
                             </button>
                             <button className="icon-btn delete-btn" title="Удалить" onClick={() => handleDelete('vehicle', v.vehicle_id)}>
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>
                             </button>
                        </div>
                      </div>
                    ))}
                    {filteredVehicles.length === 0 && <div className="no-data">Транспорт не найден</div>}
                  </div>
                </>
              )}
            </>
          )}

          {view === 'drivers' && (
            <>
              <div className="page-header drivers-header">
                <div>
                    <h2>Водители</h2>
                    <p>Управление данными водителей</p>
                </div>
                <button className="add-btn" onClick={() => openModal('driver')}>+ Добавить водителя</button>
              </div>

              <div className="search-row">
                   <div className="search-input-wrapper">
                     <span className="search-icon">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
                     </span>
                     <input 
                        type="text" 
                        className="search-input-custom" 
                        placeholder="Поиск по имени и номеру телефона..." 
                        value={driverSearch}
                        onChange={(e) => setDriverSearch(e.target.value)}
                     />
                   </div>
                   <button className="filter-btn-custom">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>
                   </button>
              </div>

              <div className="drivers-grid">
                  {filteredDrivers.map(d => (
                      <div key={d.driver_id} className="driver-card">
                          <div className="driver-card-header">
                               <div className="driver-name">{d.full_name}</div>
                               <span className={`status-badge-capsule ${d.current_route_id ? 'status-in-progress' : 'status-completed'}`}>
                                   {d.current_route_id ? 'В рейсе' : 'Свободен'}
                               </span>
                          </div>
                          
                          <div className="driver-info">
                              <div className="info-row">
                                  <span className="info-label">Телефон:</span>
                                  <span className="info-value link-color">{d.phone || d.contact_phone || '—'}</span>
                              </div>
                              <div className="info-row">
                                  <span className="info-label">Стаж:</span>
                                  <span className="info-value box-value">{d.experience_years ? `${d.experience_years} лет` : '—'}</span>
                              </div>
                              <div className="info-row">
                                  <span className="info-label">Маршрут:</span>
                                  <span className="info-value">{d.route_from ? `${d.route_from} - ${d.route_to}` : '-'}</span>
                              </div>
                              <div className="info-row">
                                  <span className="info-label">Машина:</span>
                                  <span className="info-value">{d.brand ? `${d.brand} ${d.model}` : '-'}</span>
                              </div>
                          </div>

                          <div className="driver-actions-footer">
                               <button className="icon-btn edit-btn" title="Редактировать" onClick={() => openModal('driver', d)}>
                                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
                               </button>
                               <button className="icon-btn delete-btn" title="Удалить" onClick={() => handleDelete('driver', d.driver_id)}>
                                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>
                               </button>
                          </div>
                      </div>
                  ))}
                  {filteredDrivers.length === 0 && <div className="no-data">Водители не найдены</div>}
              </div>
            </>
          )}

          {view === 'clients' && (
            <>
              <div className="page-header clients-header">
                <div>
                    <h2>Клиенты</h2>
                    <p>Управление данными клиентов</p>
                </div>
                <button className="add-btn" onClick={() => openModal('client')}>+ Добавить клиента</button>
              </div>

              <div className="search-row">
                   <div className="search-input-wrapper">
                     <span className="search-icon">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
                     </span>
                     <input 
                        type="text" 
                        className="search-input-custom" 
                        placeholder="Поиск по имени и номеру телефона..." 
                        value={clientSearch}
                        onChange={(e) => setClientSearch(e.target.value)}
                     />
                   </div>
                   <button className="filter-btn-custom">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>
                   </button>
              </div>

              <div className="clients-grid">
                  {filteredClients.map(c => (
                      <div key={c.client_id} className="client-card">
                          <div className="client-card-header">
                               <div className="client-name">{c.name}</div>
                          </div>
                          
                          <div className="client-info">
                              <div className="info-row">
                                  <span className="info-label">Телефон:</span>
                                  <span className="info-value link-color">
                                      {c.phone || c.contact_phone || (c.contact_info && c.contact_info.match(/[\d\+\(\)\s-]{10,}/) ? c.contact_info.match(/[\d\+\(\)\s-]{10,}/)[0] : '—')}
                                  </span>
                              </div>
                              <div className="info-row">
                                  <span className="info-label">Почта:</span>
                                  <span className="info-value link-color">
                                      {c.email || c.contact_email || (c.contact_info && c.contact_info.match(/[\w\.-]+@[\w\.-]+/) ? c.contact_info.match(/[\w\.-]+@[\w\.-]+/)[0] : '—')}
                                  </span>
                              </div>
                          </div>

                          <div className="client-actions-footer">
                           <button className="icon-btn edit-btn" title="Редактировать" onClick={() => openModal('client', c)}>
                              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
                           </button>
                           <button className="icon-btn delete-btn" title="Удалить" onClick={() => handleDelete('client', c.client_id)}>
                              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>
                           </button>
                           <button className="icon-btn history-btn" title="История заказов" onClick={() => alert('История заказов в разработке')}>
                              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>
                           </button>
                          </div>
                      </div>
                  ))}
                  {filteredClients.length === 0 && <div className="no-data">Клиенты не найдены</div>}
              </div>
            </>
          )}

          {view === 'orders' && (
            <>
              <div className="page-header orders-header">
                <div>
                    <h2>Заказы</h2>
                    <p>Управление заказами и доставками</p>
                </div>
                <button className="add-btn" onClick={() => openModal('order')}>+ Создать заказ</button>
              </div>

              <div className="search-row">
                   <div className="search-input-wrapper">
                     <span className="search-icon">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
                     </span>
                     <input 
                        type="text" 
                        className="search-input-custom" 
                        placeholder="Поиск по номеру заказа, клиенту или маршруту..." 
                        value={orderSearch}
                        onChange={(e) => setOrderSearch(e.target.value)}
                     />
                   </div>
                   <button className="filter-btn-custom">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"></polygon></svg>
                      <span style={{marginLeft: '8px', fontWeight: 500}}>Фильтры</span>
                   </button>
              </div>

              <div className="tabs-container">
                  <button className={`tab-btn ${orderTab === 'all' ? 'active' : ''}`} onClick={() => setOrderTab('all')}>Все заказы</button>
                  <button className={`tab-btn ${orderTab === 'active' ? 'active' : ''}`} onClick={() => setOrderTab('active')}>Активные</button>
                  <button className={`tab-btn ${orderTab === 'completed' ? 'active' : ''}`} onClick={() => setOrderTab('completed')}>Выполненные</button>
              </div>

              <div className="table-container">
                  <table className="admin-table orders-table">
                    <thead>
                      <tr>
                        <th>№ Заказа</th>
                        <th>Клиент</th>
                        <th>Груз</th>
                        <th>Маршрут</th>
                        <th>Дата</th>
                        <th>Стоимость</th>
                        <th>Статус</th>
                        <th>Действия</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredOrders.map(o => (
                        <tr key={o.order_id}>
                          <td><strong>ORD-{String(o.order_id).padStart(3, '0')}</strong></td>
                          <td>
                              <div style={{fontWeight: 600}}>{o.client_name || 'Клиент удален'}</div>
                              <div style={{fontSize: '12px', color: '#6b7280'}}>{o.weight_tons} тонн</div>
                          </td>
                          <td>{o.cargo_description}</td>
                          <td>
                              <div style={{fontWeight: 600}}>{o.route_from} - {o.route_to}</div>
                              <div style={{fontSize: '12px', color: '#6b7280'}}>{o.distance_km} км</div>
                          </td>
                          <td>{new Date(o.departure_date).toLocaleDateString('ru-RU')}</td>
                          <td><strong>{Number(o.cost).toLocaleString('ru-RU')} ₽</strong></td>
                          <td>
                            <span className={`status-badge-capsule ${
                                ['выполнен', 'доставлен'].includes(o.status.toLowerCase()) ? 'status-completed' :
                                ['в пути', 'назначен', 'загрузка'].includes(o.status.toLowerCase()) ? 'status-in-progress' :
                                'status-pending'
                            }`}>
                              {o.status.charAt(0).toUpperCase() + o.status.slice(1)}
                            </span>
                          </td>
                          <td>
                            <div className="action-buttons" style={{justifyContent: 'flex-start'}}>
                                <button className="btn-icon" onClick={() => openModal('order_details', o)} title="Детали">👁️</button>
                                <button className="btn-icon edit" onClick={() => openModal('order', o)} title="Редактировать">✏️</button>
                                <button className="btn-icon delete" onClick={() => handleDelete('order', o.order_id)} title="Удалить">🗑️</button>
                            </div>
                          </td>
                        </tr>
                      ))}
                      {filteredOrders.length === 0 && <tr><td colSpan="8" style={{textAlign: 'center', padding: '32px', color: '#6b7280'}}>Заказы не найдены</td></tr>}
                    </tbody>
                  </table>
              </div>
            </>
          )}

          {view === 'routes' && (
            <>
              <div className="page-header routes-header">
                <div>
                    <h2>Планирование маршрутов</h2>
                    <p>Оптимизация доставок и распределение заказов</p>
                </div>
                <div style={{display: 'flex', gap: '12px'}}>

                    <button className="add-btn" onClick={() => openModal('route_create')}>+ Создать маршрут</button>
                </div>
              </div>

              <div className="search-row">
                   <div className="search-input-wrapper">
                     <span className="search-icon">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
                     </span>
                     <input 
                        type="text" 
                        className="search-input-custom" 
                        placeholder="Поиск по маршруту, авто или водителю..." 
                        value={routeSearch}
                        onChange={(e) => setRouteSearch(e.target.value)}
                     />
                   </div>
                   <button className="filter-btn-custom">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"></polygon></svg>
                      <span style={{marginLeft: '8px', fontWeight: 500}}>Фильтры</span>
                   </button>
              </div>

              <div className="routes-container">
                  {/* Left Column: Active Routes */}
                  <div className="active-routes-column">
                      <h3>Активные маршруты</h3>
                      <div className="drivers-grid">
                          {filteredRoutes.length === 0 ? (
                              <div className="no-data">
                                  <div style={{marginBottom: '12px'}}>
                                      <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#d1d5db" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
                                  </div>
                                  <p>Маршруты не найдены</p>
                                  <p style={{fontSize: '13px', marginTop: '4px'}}>Создайте новый маршрут или измените параметры поиска</p>
                              </div>
                          ) : (
                              filteredRoutes.map(route => (
                              <div key={route.id} className="driver-card">
                                  <div className="driver-card-header">
                                      <div className="driver-name">{route.name}</div>
                                      <span className={`status-badge-capsule ${
                                          route.status === 'В работе' ? 'status-in-progress' : 
                                          route.status === 'Завершен' ? 'status-completed' : 'status-pending'
                                      }`}>
                                          {route.status}
                                      </span>
                                  </div>
                                  
                                  <div className="driver-info">
                                      <div className="info-row">
                                          <span className="info-label">Транспорт:</span>
                                          <span className="info-value">{route.vehicle}</span>
                                      </div>
                                      <div className="info-row">
                                          <span className="info-label">Расстояние:</span>
                                          <span className="info-value">{route.distance} км</span>
                                      </div>
                                      <div className="info-row">
                                          <span className="info-label">Время:</span>
                                          <span className="info-value">{route.time}</span>
                                      </div>
                                      <div className="info-row">
                                          <span className="info-label">Эффективность:</span>
                                          <span className="info-value" style={{color: '#059669'}}>{route.efficiency}%</span>
                                      </div>
                                      <div className="info-row">
                                          <span className="info-label">Заказы:</span>
                                          <span className="info-value box-value">{route.orders.length} шт</span>
                                      </div>
                                  </div>

                                  <div className="driver-actions-footer">
                                      <button className="icon-btn print-btn" title="Печать маршрутного листа" onClick={() => generateRouteSheet(route)}>
                                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 6 2 18 2 18 9"></polyline><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path><rect x="6" y="14" width="12" height="8"></rect></svg>
                                      </button>
                                      <button className="icon-btn assign-btn" title="Назначить рейс" onClick={() => handleAssignRace(route)}>
                                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="8.5" cy="7" r="4"></circle><line x1="20" y1="8" x2="20" y2="14"></line><line x1="23" y1="11" x2="17" y2="11"></line></svg>
                                      </button>
                                      <button className="icon-btn edit-btn" title="Детали" onClick={() => openModal('route_details', route)}>
                                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
                                      </button>
                                      <button className="icon-btn delete-btn" title="Удалить" onClick={() => handleDelete('route', route.id)}>
                                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>
                                      </button>
                                  </div>
                              </div>
                          )))}
                      </div>
                  </div>
              </div>
            </>
          )}

          {view === 'reports' && (
            <>
              <div className="page-header reports-header">
                <div>
                  <h2>Отчёты и аналитика</h2>
                  <p>Анализ работы автопарка и финансовых показателей</p>
                </div>
                <div style={{display: 'flex', gap: '12px'}}>
                    <button className="btn-outline-small" style={{display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 16px'}}>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
                        За месяц
                    </button>
                    <button className="btn-outline-small" style={{display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 16px'}} onClick={generateReport}>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
                        Экспорт
                    </button>
                </div>
              </div>

              {/* Metrics Grid */}
              <div className="stats-grid">
                <div className="stat-card">
                  <div className="stat-header">
                    <span>Общий доход</span>
                    <span style={{color: '#9ca3af'}}>$</span>
                  </div>
                  <div className="stat-value">2.4M ₽</div>
                  <div className="stat-trend" style={{color: '#059669'}}>+18%</div>
                </div>
                <div className="stat-card">
                  <div className="stat-header">
                    <span>Выполнено рейсов</span>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path><polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline><line x1="12" y1="22.08" x2="12" y2="12"></line></svg>
                  </div>
                  <div className="stat-value">168</div>
                  <div className="stat-trend" style={{color: '#059669'}}>+12%</div>
                </div>
                <div className="stat-card">
                  <div className="stat-header">
                    <span>Средняя загрузка</span>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="1" y="3" width="15" height="13"></rect><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"></polygon><circle cx="5.5" cy="18.5" r="2.5"></circle><circle cx="18.5" cy="18.5" r="2.5"></circle></svg>
                  </div>
                  <div className="stat-value">87%</div>
                  <div className="stat-trend" style={{color: '#059669'}}>+5%</div>
                </div>
                <div className="stat-card">
                  <div className="stat-header">
                    <span>Рост эффективности</span>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"></polyline><polyline points="17 6 23 6 23 12"></polyline></svg>
                  </div>
                  <div className="stat-value">15%</div>
                  <div className="stat-trend" style={{color: '#6b7280', fontSize: '11px'}}>vs прошлый месяц</div>
                </div>
              </div>

              {/* Charts Section */}
              <div className="charts-container">
                  {/* Revenue Chart */}
                  <div className="chart-card">
                      <h3>Динамика доходов</h3>
                      <div className="chart-wrapper">
                          {/* Simple SVG Line Chart */}
                          <svg viewBox="0 0 500 250" className="line-chart" style={{width: '100%', height: '100%'}}>
                              {/* Grid lines */}
                              <line x1="50" y1="50" x2="480" y2="50" stroke="#e5e7eb" strokeDasharray="4" />
                              <line x1="50" y1="100" x2="480" y2="100" stroke="#e5e7eb" strokeDasharray="4" />
                              <line x1="50" y1="150" x2="480" y2="150" stroke="#e5e7eb" strokeDasharray="4" />
                              <line x1="50" y1="200" x2="480" y2="200" stroke="#e5e7eb" strokeDasharray="4" />
                              
                              {/* Y Axis Labels */}
                              <text x="40" y="55" textAnchor="end" fontSize="12" fill="#6b7280">2400</text>
                              <text x="40" y="105" textAnchor="end" fontSize="12" fill="#6b7280">1800</text>
                              <text x="40" y="155" textAnchor="end" fontSize="12" fill="#6b7280">1200</text>
                              <text x="40" y="205" textAnchor="end" fontSize="12" fill="#6b7280">600</text>
                              <text x="40" y="245" textAnchor="end" fontSize="12" fill="#6b7280">0</text>
                              
                              {/* X Axis Labels */}
                              <text x="50" y="245" textAnchor="middle" fontSize="12" fill="#6b7280">Авг</text>
                              <text x="136" y="245" textAnchor="middle" fontSize="12" fill="#6b7280">Сен</text>
                              <text x="222" y="245" textAnchor="middle" fontSize="12" fill="#6b7280">Окт</text>
                              <text x="308" y="245" textAnchor="middle" fontSize="12" fill="#6b7280">Ноя</text>
                              <text x="394" y="245" textAnchor="middle" fontSize="12" fill="#6b7280">Дек</text>
                              <text x="480" y="245" textAnchor="middle" fontSize="12" fill="#6b7280">Янв</text>

                              {/* Line Path: Points: (50, 150), (136, 120), (222, 130), (308, 90), (394, 60), (480, 50) roughly */}
                              <path d="M50 150 L136 120 L222 130 L308 90 L394 60 L480 50" fill="none" stroke="#1f2937" strokeWidth="2" />
                              
                              {/* Dots */}
                              <circle cx="50" cy="150" r="4" fill="white" stroke="#1f2937" strokeWidth="2" />
                              <circle cx="136" cy="120" r="4" fill="white" stroke="#1f2937" strokeWidth="2" />
                              <circle cx="222" cy="130" r="4" fill="white" stroke="#1f2937" strokeWidth="2" />
                              <circle cx="308" cy="90" r="4" fill="white" stroke="#1f2937" strokeWidth="2" />
                              <circle cx="394" cy="60" r="4" fill="white" stroke="#1f2937" strokeWidth="2" />
                              <circle cx="480" cy="50" r="4" fill="white" stroke="#1f2937" strokeWidth="2" />
                          </svg>
                          <div className="chart-legend">
                              <span className="legend-item"><span className="legend-dot" style={{background: '#1f2937'}}></span>Доход (тыс. ₽)</span>
                              <span className="legend-item"><span className="legend-dot" style={{background: '#9ca3af'}}></span>Заказы</span>
                          </div>
                      </div>
                  </div>

                  {/* Pie Chart */}
                  <div className="chart-card">
                      <h3>Загрузка автопарка</h3>
                      <div className="chart-wrapper pie-wrapper">
                          <svg viewBox="0 0 200 200" className="pie-chart" style={{width: '100%', maxHeight: '220px'}}>
                             {/* Kamaz (Blue) 28% -> 100.8 deg */}
                             <path d="M100 100 L100 0 A100 100 0 0 1 195.1 69.1 L100 100" fill="#3b82f6" stroke="white" strokeWidth="1" />
                             
                             {/* MAN (Purple) 17% -> 61.2 deg (End 162 deg) */}
                             <path d="M100 100 L195.1 69.1 A100 100 0 0 1 130.9 195.1 L100 100" fill="#8b5cf6" stroke="white" strokeWidth="1" />
                             
                             {/* Volvo (Red) 15% -> 54 deg (End 216 deg) */}
                             <path d="M100 100 L130.9 195.1 A100 100 0 0 1 41.2 180.9 L100 100" fill="#ef4444" stroke="white" strokeWidth="1" />
                             
                             {/* Gazelle (Orange) 18% -> 64.8 deg (End 280.8 deg) */}
                             <path d="M100 100 L41.2 180.9 A100 100 0 0 1 18.7 30.9 L100 100" fill="#f59e0b" stroke="white" strokeWidth="1" />
                             
                             {/* MAZ (Green) 22% -> 79.2 deg (End 360 deg) */}
                             <path d="M100 100 L18.7 30.9 A100 100 0 0 1 100 0 L100 100" fill="#10b981" stroke="white" strokeWidth="1" />
                          </svg>
                          
                          {/* Labels overlay */}
                          <div className="pie-labels" style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
                              <div style={{position: 'absolute', top: '25%', right: '15%', color: '#3b82f6', fontSize: '12px', fontWeight: 600}}>КамАЗ: 28%</div>
                              <div style={{position: 'absolute', top: '65%', right: '5%', color: '#8b5cf6', fontSize: '12px', fontWeight: 600}}>МАН: 17%</div>
                              <div style={{position: 'absolute', bottom: '5%', left: '50%', transform: 'translateX(-50%)', color: '#ef4444', fontSize: '12px', fontWeight: 600}}>Volvo: 15%</div>
                              <div style={{position: 'absolute', top: '65%', left: '5%', color: '#f59e0b', fontSize: '12px', fontWeight: 600}}>ГАЗель: 18%</div>
                              <div style={{position: 'absolute', top: '25%', left: '10%', color: '#10b981', fontSize: '12px', fontWeight: 600}}>МАЗ: 22%</div>
                          </div>
                      </div>
                  </div>
              </div>
            </>
          )}

          {view === 'races' && (
            <>
              <div className="page-header races-header">
                <div>
                    <h2>Рейсы</h2>
                    <p>Управление рейсами</p>
                </div>
                <button className="add-btn" onClick={() => openModal('race_create')}>
                  + Добавить рейс
                </button>
              </div>

              <div className="search-row">
                   <div className="search-input-wrapper">
                     <span className="search-icon">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
                     </span>
                     <input 
                        type="text" 
                        className="search-input-custom" 
                        placeholder="Поиск по водителю или авто..." 
                        value={raceSearch}
                        onChange={(e) => setRaceSearch(e.target.value)}
                     />
                   </div>
                  <button className="filter-btn-custom">
                     <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"></polygon></svg>
                     <span style={{marginLeft: '8px', fontWeight: 500}}>Фильтры</span>
                  </button>
              </div>

              <div className="table-container">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>ФИО водителя</th>
                      <th>Модель авто</th>
                      <th>Регистрационный номер авто</th>
                      <th>№ заказа</th>
                      <th>№ маршрута</th>
                      <th>Дата и время начала</th>
                      <th>Дата и время завершения</th>
                      <th>Статус</th>
                      <th>Действия</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredRaces.map(race => (
                      <tr key={race.id}>
                        <td style={{fontWeight: 500}}>{race.driver_name}</td>
                        <td style={{fontWeight: 600}}>{race.vehicle_model}</td>
                        <td style={{fontFamily: 'monospace'}}>{race.license_plate}</td>
                        <td>{race.order_id}</td>
                        <td style={{textAlign: 'center'}}>{race.route_id}</td>
                        <td style={{fontSize: '13px'}}>{race.start_time}</td>
                        <td style={{fontSize: '13px'}}>{race.end_time}</td>
                        <td>
                          <span className={getStatusClass(race.status)}>
                            {race.status}
                          </span>
                        </td>
                        <td>
                          <div className="action-buttons">
                            <button className="btn-icon edit" title="Редактировать" onClick={() => openModal('race_edit', race)}>✏️</button>
                            <button className="btn-icon delete" title="Удалить" onClick={() => handleDelete('race', race.id)}>🗑️</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {filteredRaces.length === 0 && (
                      <tr>
                        <td colSpan="9" className="no-data" style={{display: 'table-cell', textAlign: 'center', padding: '32px', color: '#9ca3af'}}>
                          Рейсы не найдены
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {view !== 'dashboard' && view !== 'users' && view !== 'fleet' && view !== 'drivers' && view !== 'clients' && view !== 'orders' && view !== 'routes' && view !== 'reports' && view !== 'races' && (
            <div className="placeholder-view">
              <h2>Раздел "{menuItems.find(i => i.id === view)?.label}" в разработке</h2>
            </div>
          )}
        </div>
        
        <footer className="main-footer">
            <div className="footer-content">
              <div className="footer-left">
                 <span>&copy; 2026 ООО «АвтоЛогистика»</span>
                 <span className="footer-divider">|</span>
                 <span>Система управления автопарком</span>
              </div>
            </div>
        </footer>

      {/* Modal */}
      {isModalOpen && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>
                {modalType === 'driver' && 'Добавить водителя'}
                {modalType === 'vehicle' && 'Добавить транспорт'}
                {modalType === 'user' && 'Добавить пользователя'}
                {modalType === 'client' && 'Добавить клиента'}
                {modalType === 'order' && (formData.order_id ? 'Редактирование заказа' : 'Создание заказа')}
                {modalType === 'order_details' && `Заказ #${String(formData.order_id).padStart(3, '0')}`}
                {modalType === 'route_create' && 'Создание маршрута'}
                {modalType === 'route_edit' && 'Редактирование маршрута'}
                {modalType === 'route_details' && `Маршрут: ${formData.name}`}
                {modalType === 'race_create' && 'Создание рейса'}
                {modalType === 'race_edit' && 'Редактирование рейса'}
              </h3>
              <button className="modal-close" onClick={closeModal}>&times;</button>
            </div>
            
            {(modalType === 'order_details' || modalType === 'route_details') ? (
               <div className="modal-body">
                  {modalType === 'order_details' && (
                  <div style={{display: 'flex', flexDirection: 'column', gap: '16px'}}>
                     <div className="info-row"><span className="info-label">Клиент:</span> <span className="info-value">{formData.client_name}</span></div>
                     <div className="info-row"><span className="info-label">Телефон:</span> <span className="info-value">{formData.phone || '—'}</span></div>
                     <div className="info-row"><span className="info-label">Груз:</span> <span className="info-value">{formData.cargo_description}</span></div>
                     <div className="info-row"><span className="info-label">Вес:</span> <span className="info-value">{formData.weight_tons} т</span></div>
                     <div className="info-row"><span className="info-label">Маршрут:</span> <span className="info-value">{formData.route_from} — {formData.route_to}</span></div>
                     <div className="info-row"><span className="info-label">Расстояние:</span> <span className="info-value">{formData.distance_km} км</span></div>
                     <div className="info-row"><span className="info-label">Дата отправления:</span> <span className="info-value">{formData.departure_date ? new Date(formData.departure_date).toLocaleDateString('ru-RU') : '—'}</span></div>
                     <div className="info-row"><span className="info-label">Стоимость:</span> <span className="info-value" style={{fontWeight: 'bold'}}>{formData.cost ? Number(formData.cost).toLocaleString('ru-RU') : 0} ₽</span></div>
                     <div className="info-row">
                        <span className="info-label">Статус:</span> 
                        <span className={`status-badge-capsule ${
                              ['выполнен', 'доставлен'].includes((formData.status||'').toLowerCase()) ? 'status-completed' :
                              ['в пути', 'назначен', 'загрузка'].includes((formData.status||'').toLowerCase()) ? 'status-in-progress' :
                              'status-pending'
                          }`}>
                            {formData.status}
                        </span>
                     </div>
                  </div>
                  )}

                  {modalType === 'route_details' && (
                      <div style={{display: 'flex', flexDirection: 'column', gap: '16px'}}>
                          <div className="info-row"><span className="info-label">Название:</span> <span className="info-value">{formData.name}</span></div>
                          <div className="info-row"><span className="info-label">Транспорт:</span> <span className="info-value">{formData.vehicle}</span></div>
                          <div className="info-row"><span className="info-label">Статус:</span> <span className="info-value">{formData.status}</span></div>
                          <div className="info-row"><span className="info-label">Расстояние:</span> <span className="info-value">{formData.distance} км</span></div>
                          <div className="info-row"><span className="info-label">Время:</span> <span className="info-value">{formData.time}</span></div>
                          <div className="info-row"><span className="info-label">Эффективность:</span> <span className="info-value">{formData.efficiency}%</span></div>
                          <div className="info-row"><span className="info-label">Заказы:</span> <span className="info-value">{formData.orders?.join(', ') || 'Нет заказов'}</span></div>
                          
                          {formData.points && (
                            <div style={{marginTop: '16px'}}>
                                <h4 style={{marginBottom: '12px', fontSize: '14px', fontWeight: 600}}>Маршрут следования</h4>
                                <div className="route-timeline" style={{padding: '0 10px'}}>
                                      {formData.points.map((point, index) => (
                                          <div 
                                            key={index} 
                                            className={`timeline-point ${point.completed ? 'completed' : ''}`}
                                            onClick={() => toggleRoutePoint(formData.id, index)}
                                            style={{cursor: 'pointer'}}
                                            title="Нажмите, чтобы отметить прохождение"
                                          >
                                              <div className="point-marker">
                                                {point.completed && <span style={{color: 'white', fontSize: '10px'}}>✓</span>}
                                              </div>
                                              <span className="point-name">{point.name}</span>
                                          </div>
                                      ))}
                                </div>
                            </div>
                          )}
                      </div>
                  )}

                  <div className="modal-footer" style={{marginTop: '24px'}}>
                     <button className="btn-cancel" onClick={closeModal}>Закрыть</button>
                  </div>
               </div>
            ) : (
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                {(modalType === 'route_create' || modalType === 'route_edit') && (
                    <>
                        <div className="form-group">
                            <label>Название маршрута *</label>
                            <input 
                                name="name" 
                                className="form-input" 
                                required 
                                value={formData.name || ''} 
                                onChange={handleInputChange}
                                placeholder="Маршрут №..."
                            />
                        </div>
                        <div className="form-group">
                            <label>Транспорт</label>
                            <select 
                                name="vehicle" 
                                className="form-select" 
                                value={formData.vehicle || ''} 
                                onChange={handleInputChange}
                            >
                                <option value="">Выберите транспорт</option>
                                {vehicles.map(v => (
                                    <option key={v.vehicle_id} value={`${v.brand} ${v.model} (${v.license_plate})`}>
                                        {v.brand} {v.model} ({v.license_plate})
                                    </option>
                                ))}
                                {/* Add some mocks if vehicles empty for demo */}
                                {vehicles.length === 0 && (
                                    <>
                                        <option value="КамАЗ-5320 (A123BC177)">КамАЗ-5320 (A123BC177)</option>
                                        <option value="MAZ-6312 (B456EK777)">MAZ-6312 (B456EK777)</option>
                                    </>
                                )}
                            </select>
                        </div>
                    </>
                )}
                {modalType === 'driver' && (
                  <>
                    <div className="form-group">
                      <label>ФИО *</label>
                      <input 
                        name="full_name" 
                        className="form-input" 
                        required 
                        value={formData.full_name || ''} 
                        onChange={handleInputChange}
                        placeholder="Иванов Иван Иванович"
                      />
                    </div>
                    <div className="form-group">
                      <label>Телефон</label>
                      <input 
                        name="phone" 
                        className="form-input" 
                        value={formData.phone || ''} 
                        onChange={handleInputChange}
                        placeholder="+7 (999) 000-00-00"
                      />
                    </div>
                    <div className="form-group">
                      <label>Стаж вождения (лет)</label>
                      <input 
                        name="experience_years" 
                        type="number" 
                        className="form-input" 
                        value={formData.experience_years || ''} 
                        onChange={handleInputChange}
                        placeholder="5"
                      />
                    </div>
                  </>
                )}

                {modalType === 'vehicle' && (
                  <>
                    <div className="form-row">
                      <div className="form-group">
                        <label>Марка (Brand) *</label>
                        <input 
                          name="brand" 
                          className="form-input" 
                          required 
                          value={formData.brand || ''} 
                          onChange={handleInputChange}
                          placeholder="Volvo"
                        />
                      </div>
                      <div className="form-group">
                        <label>Модель *</label>
                        <input 
                          name="model" 
                          className="form-input" 
                          required 
                          value={formData.model || ''} 
                          onChange={handleInputChange}
                          placeholder="FH16"
                        />
                      </div>
                    </div>
                    <div className="form-group">
                      <label>Гос. номер *</label>
                      <input 
                        name="license_plate" 
                        className="form-input" 
                        required 
                        value={formData.license_plate || ''} 
                        onChange={handleInputChange}
                        placeholder="A 123 AA 777"
                      />
                    </div>
                    <div className="form-row">
                      <div className="form-group">
                        <label>Грузоподъёмность (т) *</label>
                        <input 
                          name="capacity_tons" 
                          type="number" 
                          step="0.1"
                          className="form-input" 
                          required 
                          value={formData.capacity_tons || ''} 
                          onChange={handleInputChange}
                          placeholder="20"
                        />
                      </div>
                      <div className="form-group">
                        <label>Пробег (км)</label>
                        <input 
                          name="mileage" 
                          type="number" 
                          className="form-input" 
                          value={formData.mileage || ''} 
                          onChange={handleInputChange}
                          placeholder="0"
                        />
                      </div>
                    </div>
                    <div className="form-group">
                      <label>Дата последнего ТО</label>
                      <input 
                        name="last_maintenance_date" 
                        type="date" 
                        className="form-input" 
                        value={formData.last_maintenance_date || ''} 
                        onChange={handleInputChange}
                      />
                    </div>
                  </>
                )}

                {modalType === 'user' && (
                  <>
                    <div className="form-group">
                      <label>ФИО *</label>
                      <input 
                        name="full_name" 
                        className="form-input" 
                        required 
                        value={formData.full_name || ''} 
                        onChange={handleInputChange}
                        placeholder="Петров Петр Петрович"
                      />
                    </div>
                    <div className="form-group">
                      <label>Логин *</label>
                      <input 
                        name="login" 
                        className="form-input" 
                        required 
                        value={formData.login || ''} 
                        onChange={handleInputChange}
                        placeholder="user123"
                      />
                    </div>
                    <div className="form-group">
                      <label>Пароль *</label>
                      <input 
                        name="password" 
                        type="password"
                        className="form-input" 
                        required 
                        value={formData.password || ''} 
                        onChange={handleInputChange}
                        placeholder="******"
                      />
                    </div>
                    <div className="form-group">
                      <label>Роль *</label>
                      <select 
                        name="role" 
                        className="form-input" 
                        required 
                        value={formData.role || ''} 
                        onChange={handleInputChange}
                      >
                        <option value="">Выберите роль</option>
                        <option value="Администратор">Администратор</option>
                        <option value="Руководитель">Руководитель</option>
                        <option value="Логист">Логист</option>
                      </select>
                    </div>
                  </>
                )}

                {modalType === 'client' && (
                  <>
                    <div className="form-group">
                      <label>ФИО / Название *</label>
                      <input 
                        name="name" 
                        className="form-input" 
                        required 
                        value={formData.name || ''} 
                        onChange={handleInputChange}
                        placeholder="Иванов Иван Иванович"
                      />
                    </div>
                    <div className="form-group">
                      <label>Телефон</label>
                      <input 
                        name="phone" 
                        className="form-input" 
                        value={formData.phone || ''} 
                        onChange={handleInputChange}
                        placeholder="+7 (999) 000-00-00"
                      />
                    </div>
                    <div className="form-group">
                      <label>Email</label>
                      <input 
                        name="email" 
                        type="email"
                        className="form-input" 
                        value={formData.email || ''} 
                        onChange={handleInputChange}
                        placeholder="email@example.com"
                      />
                    </div>
                    <div className="form-group">
                      <label>Доп. информация</label>
                      <textarea 
                        name="contact_info" 
                        className="form-input" 
                        value={formData.contact_info || ''} 
                        onChange={handleInputChange}
                        rows="3"
                      />
                    </div>
                  </>
                )}

                {modalType === 'order' && (
                  <>
                    <div className="form-group">
                      <label>Клиент *</label>
                      <select 
                        name="client_id" 
                        className="form-input" 
                        required 
                        value={formData.client_id || ''} 
                        onChange={handleInputChange}
                      >
                        <option value="">Выберите клиента</option>
                        {clients.map(c => (
                            <option key={c.client_id} value={c.client_id}>{c.name}</option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group">
                      <label>Описание груза *</label>
                      <input 
                        name="cargo_description" 
                        className="form-input" 
                        required 
                        value={formData.cargo_description || ''} 
                        onChange={handleInputChange}
                        placeholder="Например: Строительные материалы"
                      />
                    </div>
                    <div className="form-group">
                      <label>Вес (тонн) *</label>
                      <input 
                        name="weight_tons" 
                        type="number"
                        step="0.1"
                        className="form-input" 
                        required 
                        value={formData.weight_tons || ''} 
                        onChange={handleInputChange}
                        placeholder="1.5"
                      />
                    </div>
                    <div className="form-row">
                      <div className="form-group">
                        <label>Откуда *</label>
                        <input 
                          name="route_from" 
                          className="form-input" 
                          required 
                          value={formData.route_from || ''} 
                          onChange={handleInputChange}
                          placeholder="Москва"
                        />
                      </div>
                      <div className="form-group">
                        <label>Куда *</label>
                        <input 
                          name="route_to" 
                          className="form-input" 
                          required 
                          value={formData.route_to || ''} 
                          onChange={handleInputChange}
                          placeholder="Казань"
                        />
                      </div>
                    </div>
                    <div className="form-row">
                      <div className="form-group">
                        <label>Расстояние (км)</label>
                        <input 
                          name="distance_km" 
                          type="number"
                          className="form-input" 
                          value={formData.distance_km || ''} 
                          onChange={handleInputChange}
                          placeholder="800"
                        />
                      </div>
                      <div className="form-group">
                        <label>Дата отправления</label>
                        <input 
                          name="departure_date" 
                          type="date"
                          className="form-input" 
                          value={formData.departure_date ? formData.departure_date.split('T')[0] : ''} 
                          onChange={handleInputChange}
                        />
                      </div>
                    </div>
                    <div className="form-row">
                      <div className="form-group">
                        <label>Стоимость (₽)</label>
                        <input 
                          name="cost" 
                          type="number"
                          className="form-input" 
                          value={formData.cost || ''} 
                          onChange={handleInputChange}
                          placeholder="50000"
                        />
                      </div>
                      <div className="form-group">
                        <label>Статус</label>
                        <select 
                          name="status" 
                          className="form-input" 
                          value={formData.status || 'создан'} 
                          onChange={handleInputChange}
                        >
                          <option value="создан">Создан</option>
                          <option value="назначен">Назначен</option>
                          <option value="загрузка">Загрузка</option>
                          <option value="в пути">В пути</option>
                          <option value="ожидает">Ожидает</option>
                          <option value="выполнен">Выполнен</option>
                          <option value="доставлен">Доставлен</option>
                        </select>
                      </div>
                    </div>
                  </>
                )}

                {(modalType === 'race_create' || modalType === 'race_edit') && (
                  <>
                    <div className="form-group">
                      <label>Плановый маршрут *</label>
                      <select 
                        name="planned_route_id" 
                        className="form-input" 
                        required 
                        disabled={modalType === 'race_edit'}
                        value={formData.planned_route_id || ''} 
                        onChange={handleInputChange}
                      >
                        <option value="">-- Выберите маршрут --</option>
                        {activeRoutes.map(r => (
                           <option key={r.id} value={r.id}>
                             #{r.id} {r.route_from} - {r.route_to} ({new Date(r.planned_departure).toLocaleDateString()})
                           </option>
                        ))}
                      </select>
                    </div>

                    <div className="form-group">
                      <label>Водитель *</label>
                      <select 
                        name="driver_id" 
                        className="form-input" 
                        required 
                        value={formData.driver_id || ''} 
                        onChange={handleInputChange}
                      >
                        <option value="">-- Выберите водителя --</option>
                        {drivers.map(d => (
                          <option key={d.driver_id} value={d.driver_id}>
                            {d.full_name} ({d.phone || '-'})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="form-group">
                      <label>Транспорт *</label>
                      <select 
                        name="vehicle_id" 
                        className="form-input" 
                        required 
                        value={formData.vehicle_id || ''} 
                        onChange={handleInputChange}
                      >
                        <option value="">-- Выберите транспорт --</option>
                        {vehicles.map(v => (
                          <option key={v.vehicle_id} value={v.vehicle_id}>
                            {v.brand} {v.model} ({v.license_plate}) - {v.capacity_tons}т
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="form-row">
                        <div className="form-group">
                          <label>Начало рейса *</label>
                          <input 
                            name="start_time" 
                            type="datetime-local"
                            className="form-input" 
                            required 
                            value={formData.start_time || ''} 
                            onChange={handleInputChange}
                          />
                        </div>
                        <div className="form-group">
                          <label>Статус</label>
                          <select 
                            name="status" 
                            className="form-input" 
                            value={formData.status || 'назначен'} 
                            onChange={handleInputChange}
                          >
                            <option value="назначен">Назначен</option>
                            <option value="в пути">В пути</option>
                          </select>
                        </div>
                    </div>
                  </>
                )}
              </div>
              <div className="modal-footer">
                <button type="button" className="btn-cancel" onClick={closeModal}>Отмена</button>
                <button type="submit" className="btn-submit">Сохранить</button>
              </div>
            </form>
            )}
          </div>
        </div>
      )}


      </main>
    </div>
  );
}

export default Dashboard;
