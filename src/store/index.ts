import { create } from 'zustand';
import type { 
  User, Project, Property, Lead, Customer, Booking, Payment, 
  ChannelPartner, Task, Notification, DashboardStats 
} from '@/types';

// View/Module types
type ModuleType = 'dashboard' | 'leads' | 'customers' | 'properties' | 'bookings' | 'payments' | 'commissions' | 'construction' | 'reports' | 'settings' | 'users' | 'channel-partners';
type ModalType = 'none' | 'lead' | 'customer' | 'booking' | 'payment' | 'property' | 'project' | 'user' | 'task' | 'filter' | 'confirm';

interface ERPState {
  // Current User
  currentUser: User | null;
  
  // Active Module/View
  activeModule: ModuleType;
  
  // Projects
  projects: Project[];
  currentProject: Project | null;
  
  // Properties
  properties: Property[];
  selectedProperty: Property | null;
  propertyFilters: {
    status?: string;
    type?: string;
    configuration?: string;
    minPrice?: number;
    maxPrice?: number;
    minArea?: number;
    maxArea?: number;
    projectId?: string;
  };
  
  // Leads
  leads: Lead[];
  selectedLead: Lead | null;
  leadFilters: {
    status?: string;
    source?: string;
    projectId?: string;
    assignedToId?: string;
    priority?: string;
    dateFrom?: string;
    dateTo?: string;
    search?: string;
  };
  
  // Customers
  customers: Customer[];
  selectedCustomer: Customer | null;
  customerFilters: {
    kycStatus?: string;
    type?: string;
    projectId?: string;
    search?: string;
  };
  
  // Bookings
  bookings: Booking[];
  selectedBooking: Booking | null;
  bookingFilters: {
    status?: string;
    projectId?: string;
    customerId?: string;
    dateFrom?: string;
    dateTo?: string;
    search?: string;
  };
  
  // Payments
  payments: Payment[];
  selectedPayment: Payment | null;
  paymentFilters: {
    status?: string;
    type?: string;
    mode?: string;
    projectId?: string;
    customerId?: string;
    dateFrom?: string;
    dateTo?: string;
    search?: string;
  };
  
  // Channel Partners
  channelPartners: ChannelPartner[];
  selectedChannelPartner: ChannelPartner | null;
  
  // Tasks
  tasks: Task[];
  selectedTask: Task | null;
  
  // Notifications
  notifications: Notification[];
  unreadNotifications: number;
  
  // Dashboard Stats
  dashboardStats: DashboardStats | null;
  
  // UI State
  sidebarOpen: boolean;
  isLoading: boolean;
  modalOpen: ModalType;
  modalData: Record<string, unknown>;
  
  // Actions
  setCurrentUser: (user: User | null) => void;
  setActiveModule: (module: ModuleType) => void;
  
  setProjects: (projects: Project[]) => void;
  setCurrentProject: (project: Project | null) => void;
  addProject: (project: Project) => void;
  updateProject: (id: string, updates: Partial<Project>) => void;
  deleteProject: (id: string) => void;
  
  setProperties: (properties: Property[]) => void;
  setSelectedProperty: (property: Property | null) => void;
  setPropertyFilters: (filters: Partial<ERPState['propertyFilters']>) => void;
  
  setLeads: (leads: Lead[]) => void;
  setSelectedLead: (lead: Lead | null) => void;
  setLeadFilters: (filters: Partial<ERPState['leadFilters']>) => void;
  addLead: (lead: Lead) => void;
  updateLead: (id: string, updates: Partial<Lead>) => void;
  deleteLead: (id: string) => void;
  
  setCustomers: (customers: Customer[]) => void;
  setSelectedCustomer: (customer: Customer | null) => void;
  setCustomerFilters: (filters: Partial<ERPState['customerFilters']>) => void;
  addCustomer: (customer: Customer) => void;
  updateCustomer: (id: string, updates: Partial<Customer>) => void;
  deleteCustomer: (id: string) => void;
  
  setBookings: (bookings: Booking[]) => void;
  setSelectedBooking: (booking: Booking | null) => void;
  setBookingFilters: (filters: Partial<ERPState['bookingFilters']>) => void;
  addBooking: (booking: Booking) => void;
  updateBooking: (id: string, updates: Partial<Booking>) => void;
  deleteBooking: (id: string) => void;
  
  setPayments: (payments: Payment[]) => void;
  setSelectedPayment: (payment: Payment | null) => void;
  setPaymentFilters: (filters: Partial<ERPState['paymentFilters']>) => void;
  addPayment: (payment: Payment) => void;
  updatePayment: (id: string, updates: Partial<Payment>) => void;
  deletePayment: (id: string) => void;
  
  setChannelPartners: (channelPartners: ChannelPartner[]) => void;
  setSelectedChannelPartner: (channelPartner: ChannelPartner | null) => void;
  
  setTasks: (tasks: Task[]) => void;
  setSelectedTask: (task: Task | null) => void;
  
  setNotifications: (notifications: Notification[]) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  
  setDashboardStats: (stats: DashboardStats | null) => void;
  
  toggleSidebar: () => void;
  setLoading: (loading: boolean) => void;
  setModalOpen: (modal: ModalType, data?: Record<string, unknown>) => void;
  closeModal: () => void;
}

export const useERPStore = create<ERPState>((set) => ({
  // Initial state
  currentUser: null,
  activeModule: 'dashboard',
  projects: [],
  currentProject: null,
  properties: [],
  selectedProperty: null,
  propertyFilters: {},
  leads: [],
  selectedLead: null,
  leadFilters: {},
  customers: [],
  selectedCustomer: null,
  customerFilters: {},
  bookings: [],
  selectedBooking: null,
  bookingFilters: {},
  payments: [],
  selectedPayment: null,
  paymentFilters: {},
  channelPartners: [],
  selectedChannelPartner: null,
  tasks: [],
  selectedTask: null,
  notifications: [],
  unreadNotifications: 0,
  dashboardStats: null,
  sidebarOpen: true,
  isLoading: false,
  modalOpen: 'none',
  modalData: {},
  
  // User Actions
  setCurrentUser: (user) => set({ currentUser: user }),
  setActiveModule: (module) => set({ activeModule: module }),
  
  // Project Actions
  setProjects: (projects) => set({ projects }),
  setCurrentProject: (project) => set({ currentProject: project }),
  addProject: (project) => set((state) => ({ projects: [...state.projects, project] })),
  updateProject: (id, updates) => set((state) => ({
    projects: state.projects.map((p) => p.id === id ? { ...p, ...updates } : p),
    currentProject: state.currentProject?.id === id ? { ...state.currentProject, ...updates } : state.currentProject,
  })),
  deleteProject: (id) => set((state) => ({
    projects: state.projects.filter((p) => p.id !== id),
    currentProject: state.currentProject?.id === id ? null : state.currentProject,
  })),
  
  // Property Actions
  setProperties: (properties) => set({ properties }),
  setSelectedProperty: (property) => set({ selectedProperty: property }),
  setPropertyFilters: (filters) => set((state) => ({ propertyFilters: { ...state.propertyFilters, ...filters } })),
  
  // Lead Actions
  setLeads: (leads) => set({ leads }),
  setSelectedLead: (lead) => set({ selectedLead: lead }),
  setLeadFilters: (filters) => set((state) => ({ leadFilters: { ...state.leadFilters, ...filters } })),
  addLead: (lead) => set((state) => ({ leads: [...state.leads, lead] })),
  updateLead: (id, updates) => set((state) => ({
    leads: state.leads.map((l) => l.id === id ? { ...l, ...updates } : l),
    selectedLead: state.selectedLead?.id === id ? { ...state.selectedLead, ...updates } : state.selectedLead,
  })),
  deleteLead: (id) => set((state) => ({
    leads: state.leads.filter((l) => l.id !== id),
    selectedLead: state.selectedLead?.id === id ? null : state.selectedLead,
  })),
  
  // Customer Actions
  setCustomers: (customers) => set({ customers }),
  setSelectedCustomer: (customer) => set({ selectedCustomer: customer }),
  setCustomerFilters: (filters) => set((state) => ({ customerFilters: { ...state.customerFilters, ...filters } })),
  addCustomer: (customer) => set((state) => ({ customers: [...state.customers, customer] })),
  updateCustomer: (id, updates) => set((state) => ({
    customers: state.customers.map((c) => c.id === id ? { ...c, ...updates } : c),
    selectedCustomer: state.selectedCustomer?.id === id ? { ...state.selectedCustomer, ...updates } : state.selectedCustomer,
  })),
  deleteCustomer: (id) => set((state) => ({
    customers: state.customers.filter((c) => c.id !== id),
    selectedCustomer: state.selectedCustomer?.id === id ? null : state.selectedCustomer,
  })),
  
  // Booking Actions
  setBookings: (bookings) => set({ bookings }),
  setSelectedBooking: (booking) => set({ selectedBooking: booking }),
  setBookingFilters: (filters) => set((state) => ({ bookingFilters: { ...state.bookingFilters, ...filters } })),
  addBooking: (booking) => set((state) => ({ bookings: [...state.bookings, booking] })),
  updateBooking: (id, updates) => set((state) => ({
    bookings: state.bookings.map((b) => b.id === id ? { ...b, ...updates } : b),
    selectedBooking: state.selectedBooking?.id === id ? { ...state.selectedBooking, ...updates } : state.selectedBooking,
  })),
  deleteBooking: (id) => set((state) => ({
    bookings: state.bookings.filter((b) => b.id !== id),
    selectedBooking: state.selectedBooking?.id === id ? null : state.selectedBooking,
  })),
  
  // Payment Actions
  setPayments: (payments) => set({ payments }),
  setSelectedPayment: (payment) => set({ selectedPayment: payment }),
  setPaymentFilters: (filters) => set((state) => ({ paymentFilters: { ...state.paymentFilters, ...filters } })),
  addPayment: (payment) => set((state) => ({ payments: [...state.payments, payment] })),
  updatePayment: (id, updates) => set((state) => ({
    payments: state.payments.map((p) => p.id === id ? { ...p, ...updates } : p),
    selectedPayment: state.selectedPayment?.id === id ? { ...state.selectedPayment, ...updates } : state.selectedPayment,
  })),
  deletePayment: (id) => set((state) => ({
    payments: state.payments.filter((p) => p.id !== id),
    selectedPayment: state.selectedPayment?.id === id ? null : state.selectedPayment,
  })),
  
  // Channel Partner Actions
  setChannelPartners: (channelPartners) => set({ channelPartners }),
  setSelectedChannelPartner: (channelPartner) => set({ selectedChannelPartner: channelPartner }),
  
  // Task Actions
  setTasks: (tasks) => set({ tasks }),
  setSelectedTask: (task) => set({ selectedTask: task }),
  
  // Notification Actions
  setNotifications: (notifications) => set({ 
    notifications,
    unreadNotifications: notifications.filter(n => !n.isRead).length,
  }),
  markNotificationRead: (id) => set((state) => ({
    notifications: state.notifications.map(n => n.id === id ? { ...n, isRead: true } : n),
    unreadNotifications: Math.max(0, state.unreadNotifications - 1),
  })),
  markAllNotificationsRead: () => set((state) => ({
    notifications: state.notifications.map(n => ({ ...n, isRead: true })),
    unreadNotifications: 0,
  })),
  
  // Dashboard Actions
  setDashboardStats: (stats) => set({ dashboardStats: stats }),
  
  // UI Actions
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
  setLoading: (loading) => set({ isLoading: loading }),
  setModalOpen: (modal, data = {}) => set({ modalOpen: modal, modalData: data }),
  closeModal: () => set({ modalOpen: 'none', modalData: {} }),
}));
