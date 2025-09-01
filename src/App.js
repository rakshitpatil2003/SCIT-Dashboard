import React, { useState, useEffect } from 'react';
import * as XLSX from 'xlsx';
import _ from 'lodash';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis } from 'recharts';
import './App.css';

const App = () => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDetails, setSelectedDetails] = useState(null);

  // Replace with your Google Sheet ID
  const SHEET_ID = '19TLWTzcSooJm0JZTb8IstkmPo7aS01_l';
  const SHEET_NAME = 'Data'; // Replace with your actual sheet name if different

  useEffect(() => {
    loadDataFromGoogleSheet();
  }, []);

  const loadDataFromGoogleSheet = async () => {
    try {
      setLoading(true);
      
      // Construct the Google Sheets CSV export URL
      const url = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?tqx=out:csv&sheet=${SHEET_NAME}`;
      
      console.log('Fetching data from:', url);
      
      const response = await fetch(url);
      const csvText = await response.text();
      
      // Parse CSV data
      const workbook = XLSX.read(csvText, { type: 'string' });
      const worksheet = workbook.Sheets[workbook.SheetNames[0]];
      const jsonData = XLSX.utils.sheet_to_json(worksheet);
      
      console.log('Data loaded:', jsonData.length, 'records');
      setData(jsonData);
      setLoading(false);
    } catch (error) {
      console.error('Error loading data from Google Sheet:', error);
      setLoading(false);
      alert('Failed to load data. Please check your Google Sheet settings and ID.');
    }
  };

  const showDetails = (filteredData, title) => {
    setSelectedDetails({ data: filteredData, title });
  };

  const closeDetails = () => {
    setSelectedDetails(null);
  };

  // Helper function to create work experience ranges
  const getWorkExpRange = (months) => {
    if (!months || months === 0) return 'Freshers';
    if (months <= 12) return '1-12 months';
    if (months <= 24) return '13-24 months';
    if (months <= 36) return '25-36 months';
    return '36+ months';
  };

  // Helper function to check if student has good academics (>60%)
  const hasGoodAcademics = (student) => {
    const class10 = parseFloat(student['Class X Percentage']) || 0;
    const class12 = parseFloat(student['Class XII Percentage']) || 0;
    const graduation = parseFloat(student['Graduation Percentage']) || 0;
    const diploma = parseFloat(student['Diploma Percentage']) || 0;
    
    return class10 > 60 && class12 > 60 && (graduation > 60 || (diploma > 60 && graduation === 0));
  };

  // Colors for charts
  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8', '#82CA9D', '#FFC658', '#FF7C7C'];

  // Chart component
  const PieChartComponent = ({ data, title }) => {
    return (
      <div style={{ width: '400px', height: '300px' }}>
        <h4 style={{ textAlign: 'center', marginBottom: '10px', fontSize: '16px' }}>{title}</h4>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              labelLine={false}
              label={({ name, value, percent }) => `${name}: ${value} (${(percent * 100).toFixed(0)}%)`}
              outerRadius={80}
              fill="#8884d8"
              dataKey="value"
            >
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip />
          </PieChart>
        </ResponsiveContainer>
      </div>
    );
  };

  // Bar chart component for better visualization of some data
  const BarChartComponent = ({ data, title }) => {
    return (
      <div style={{ width: '400px', height: '300px' }}>
        <h4 style={{ textAlign: 'center', marginBottom: '10px', fontSize: '16px' }}>{title}</h4>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
            <XAxis dataKey="name" />
            <YAxis />
            <Tooltip />
            <Bar dataKey="placed" fill="#00C49F" name="Placed" />
            <Bar dataKey="unplaced" fill="#FF8042" name="Unplaced" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    );
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <div>
          <h2>Loading SCIT Dashboard...</h2>
          <p>Fetching data from Google Sheet...</p>
        </div>
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <div>
          <h2>No Data Found</h2>
          <p>Please check your Google Sheet ID and make sure the sheet is publicly accessible.</p>
          <button onClick={loadDataFromGoogleSheet} style={{ padding: '10px 20px', marginTop: '10px' }}>
            Retry Loading Data
          </button>
        </div>
      </div>
    );
  }

  // 1. Company-wise Placement
  const companyGroups = _.groupBy(data, 'Placed in Company');
  const companyData = Object.entries(companyGroups).map(([company, students]) => ({
    company: company || 'Not Placed',
    count: students.length,
    students
  })).sort((a, b) => {
    if (a.company === 'Not Placed') return 1;
    if (b.company === 'Not Placed') return -1;
    return b.count - a.count;
  });

  // Chart data for companies (top 10)
  const companyChartData = companyData.slice(0, 10).map(item => ({
    name: item.company.length > 15 ? item.company.substring(0, 15) + '...' : item.company,
    value: item.count
  }));

  // 2. Gender Distribution
  const genderData = _(data)
    .groupBy('Gender')
    .map((students, gender) => {
      const placed = students.filter(s => s['Placed/Unplaced'] === 'Placed').length;
      const unplaced = students.filter(s => s['Placed/Unplaced'] === 'Unplaced').length;
      const itbmStudents = students.filter(s => s['Programme Name'] === 'MBA - ITBM');
      const dsdaStudents = students.filter(s => s['Programme Name'] === 'MBA - DS & DA');
      
      return {
        gender,
        placed,
        unplaced,
        total: students.length,
        itbm: itbmStudents.length,
        dsda: dsdaStudents.length,
        students
      };
    })
    .value();

  // Chart data for gender
  const genderChartData = genderData.map(item => ({
    name: item.gender,
    placed: item.placed,
    unplaced: item.unplaced
  }));

  // 3. Program-wise Distribution
  const programData = _(data)
    .groupBy('Programme Name')
    .map((students, program) => {
      const placed = students.filter(s => s['Placed/Unplaced'] === 'Placed').length;
      const unplaced = students.filter(s => s['Placed/Unplaced'] === 'Unplaced').length;
      
      return {
        program,
        placed,
        unplaced,
        total: students.length,
        students
      };
    })
    .value();

  // Chart data for programs
  const programChartData = programData.map(item => ({
    name: item.program.replace('MBA - ', ''),
    placed: item.placed,
    unplaced: item.unplaced
  }));

  // 4. Major Specialization
  const majorSpecData = _(data)
    .groupBy('Specialization Majors')
    .map((students, major) => {
      const placed = students.filter(s => s['Placed/Unplaced'] === 'Placed').length;
      const unplaced = students.filter(s => s['Placed/Unplaced'] === 'Unplaced').length;
      
      return {
        specialization: major || 'N/A',
        placed,
        unplaced,
        total: students.length,
        students
      };
    })
    .value();

  // Chart data for major specialization
  const majorSpecChartData = majorSpecData.map(item => ({
    name: item.specialization.length > 20 ? item.specialization.substring(0, 20) + '...' : item.specialization,
    placed: item.placed,
    unplaced: item.unplaced
  }));

  // 5. Minor Specialization
  const minorSpecData = _(data)
    .groupBy('Specialization Minors')
    .map((students, minor) => {
      const placed = students.filter(s => s['Placed/Unplaced'] === 'Placed').length;
      const unplaced = students.filter(s => s['Placed/Unplaced'] === 'Unplaced').length;
      
      return {
        specialization: minor || 'N/A',
        placed,
        unplaced,
        total: students.length,
        students
      };
    })
    .value();

  // Chart data for minor specialization
  const minorSpecChartData = minorSpecData.map(item => ({
    name: item.specialization.length > 20 ? item.specialization.substring(0, 20) + '...' : item.specialization,
    placed: item.placed,
    unplaced: item.unplaced
  }));

  // 6. Graduation Background
  const graduationData = _(data)
    .groupBy('Graduation Course')
    .map((students, course) => {
      const placed = students.filter(s => s['Placed/Unplaced'] === 'Placed').length;
      const unplaced = students.filter(s => s['Placed/Unplaced'] === 'Unplaced').length;
      
      return {
        course: course || 'N/A',
        placed,
        unplaced,
        total: students.length,
        students
      };
    })
    .value();

  // Chart data for graduation
  const graduationChartData = graduationData.map(item => ({
    name: item.course.length > 15 ? item.course.substring(0, 15) + '...' : item.course,
    value: item.total
  }));

  // 7. IT/Non-IT Distribution
  const itData = _(data)
    .groupBy('IT / Non IT')
    .map((students, category) => {
      const placed = students.filter(s => s['Placed/Unplaced'] === 'Placed').length;
      const unplaced = students.filter(s => s['Placed/Unplaced'] === 'Unplaced').length;
      
      return {
        category: category || 'N/A',
        placed,
        unplaced,
        total: students.length,
        students
      };
    })
    .value();

  // Chart data for IT/Non-IT
  const itChartData = itData.map(item => ({
    name: item.category,
    placed: item.placed,
    unplaced: item.unplaced
  }));

  // 8. Engineering/Non-Engineering Distribution
  const engineeringData = _(data)
    .groupBy('Engineering / Non Engineering')
    .map((students, category) => {
      const placed = students.filter(s => s['Placed/Unplaced'] === 'Placed').length;
      const unplaced = students.filter(s => s['Placed/Unplaced'] === 'Unplaced').length;
      
      return {
        category: category || 'N/A',
        placed,
        unplaced,
        total: students.length,
        students
      };
    })
    .value();

  // Chart data for Engineering
  const engineeringChartData = engineeringData.map(item => ({
    name: item.category.replace(' Engineering', '').replace('Non ', 'Non-'),
    placed: item.placed,
    unplaced: item.unplaced
  }));

  // 9. Work Experience Distribution
  const workExpData = _(data)
    .groupBy(student => getWorkExpRange(parseInt(student['Total Work Experience (In Months)']) || 0))
    .map((students, range) => {
      const placed = students.filter(s => s['Placed/Unplaced'] === 'Placed').length;
      const unplaced = students.filter(s => s['Placed/Unplaced'] === 'Unplaced').length;
      
      return {
        range,
        placed,
        unplaced,
        total: students.length,
        students
      };
    })
    .orderBy([(item) => {
      const order = ['Freshers', '1-12 months', '13-24 months', '25-36 months', '36+ months'];
      return order.indexOf(item.range);
    }], ['asc'])
    .value();

  // Chart data for work experience
  const workExpChartData = workExpData.map(item => ({
    name: item.range,
    placed: item.placed,
    unplaced: item.unplaced
  }));

  // 10. Students with Good Academics (>60%)
  const goodAcademicsStudents = data.filter(hasGoodAcademics);
  const goodAcademicsData = {
    placed: goodAcademicsStudents.filter(s => s['Placed/Unplaced'] === 'Placed').length,
    unplaced: goodAcademicsStudents.filter(s => s['Placed/Unplaced'] === 'Unplaced').length,
    total: goodAcademicsStudents.length,
    students: goodAcademicsStudents
  };

  // Chart data for academics
  const academicsChartData = [
    { name: 'Placed', value: goodAcademicsData.placed },
    { name: 'Unplaced', value: goodAcademicsData.unplaced }
  ];

  // Get all column headers from the data
  const getAllColumns = () => {
    if (data.length === 0) return [];
    return Object.keys(data[0]);
  };

  // Table and Chart Container Component
  const TableChartContainer = ({ table, chart, title }) => (
    <div style={{ backgroundColor: 'white', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)', padding: '24px', marginBottom: '24px' }}>
      <div style={{ display: 'flex', gap: '24px', alignItems: 'flex-start' }}>
        <div style={{ flex: '2' }}>
          {table}
        </div>
        <div style={{ flex: '1', minWidth: '400px' }}>
          {chart}
        </div>
      </div>
    </div>
  );

  // Table component
  const PivotTable = ({ title, data, columns, keyField = 'category' }) => (
    <div>
      <h3 style={{ fontSize: '20px', fontWeight: 'bold', marginBottom: '16px', color: '#374151' }}>{title}</h3>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', border: '1px solid #d1d5db' }}>
          <thead>
            <tr style={{ backgroundColor: '#f9fafb' }}>
              {columns.map((col, idx) => (
                <th key={idx} style={{ border: '1px solid #d1d5db', padding: '8px 16px', textAlign: 'left', fontWeight: '600' }}>
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((row, idx) => (
              <tr key={idx} style={{ ':hover': { backgroundColor: '#f9fafb' } }}>
                <td style={{ border: '1px solid #d1d5db', padding: '8px 16px' }}>{row[keyField]}</td>
                <td style={{ border: '1px solid #d1d5db', padding: '8px 16px' }}>
                  <button 
                    style={{ color: '#2563eb', cursor: 'pointer', textDecoration: 'underline', background: 'none', border: 'none' }}
                    onClick={() => showDetails(row.students.filter(s => s['Placed/Unplaced'] === 'Placed'), `${title} - ${row[keyField]} - Placed Students`)}
                  >
                    {row.placed}
                  </button>
                </td>
                <td style={{ border: '1px solid #d1d5db', padding: '8px 16px' }}>
                  <button 
                    style={{ color: '#2563eb', cursor: 'pointer', textDecoration: 'underline', background: 'none', border: 'none' }}
                    onClick={() => showDetails(row.students.filter(s => s['Placed/Unplaced'] === 'Unplaced'), `${title} - ${row[keyField]} - Unplaced Students`)}
                  >
                    {row.unplaced}
                  </button>
                </td>
                <td style={{ border: '1px solid #d1d5db', padding: '8px 16px', fontWeight: '600' }}>
                  <button 
                    style={{ color: '#059669', cursor: 'pointer', textDecoration: 'underline', background: 'none', border: 'none' }}
                    onClick={() => showDetails(row.students, `${title} - ${row[keyField]} - All Students`)}
                  >
                    {row.total}
                  </button>
                </td>
              </tr>
            ))}
            <tr style={{ backgroundColor: '#e5e7eb', fontWeight: 'bold' }}>
              <td style={{ border: '1px solid #d1d5db', padding: '8px 16px' }}>Grand Total</td>
              <td style={{ border: '1px solid #d1d5db', padding: '8px 16px' }}>
                {data.reduce((sum, row) => sum + row.placed, 0)}
              </td>
              <td style={{ border: '1px solid #d1d5db', padding: '8px 16px' }}>
                {data.reduce((sum, row) => sum + row.unplaced, 0)}
              </td>
              <td style={{ border: '1px solid #d1d5db', padding: '8px 16px' }}>
                {data.reduce((sum, row) => sum + row.total, 0)}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );

  // Special table for companies
  const CompanyTable = () => (
    <div>
      <h3 style={{ fontSize: '20px', fontWeight: 'bold', marginBottom: '16px', color: '#374151' }}>Company-wise Placement</h3>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', border: '1px solid #d1d5db' }}>
          <thead>
            <tr style={{ backgroundColor: '#f9fafb' }}>
              <th style={{ border: '1px solid #d1d5db', padding: '8px 16px', textAlign: 'left', fontWeight: '600' }}>Company Name</th>
              <th style={{ border: '1px solid #d1d5db', padding: '8px 16px', textAlign: 'left', fontWeight: '600' }}>Count</th>
            </tr>
          </thead>
          <tbody>
            {companyData.map((row, idx) => (
              <tr key={idx}>
                <td style={{ border: '1px solid #d1d5db', padding: '8px 16px' }}>{row.company}</td>
                <td style={{ border: '1px solid #d1d5db', padding: '8px 16px' }}>
                  <button 
                    style={{ color: '#2563eb', cursor: 'pointer', textDecoration: 'underline', background: 'none', border: 'none' }}
                    onClick={() => showDetails(row.students, `Company: ${row.company}`)}
                  >
                    {row.count}
                  </button>
                </td>
              </tr>
            ))}
            <tr style={{ backgroundColor: '#e5e7eb', fontWeight: 'bold' }}>
              <td style={{ border: '1px solid #d1d5db', padding: '8px 16px' }}>Grand Total</td>
              <td style={{ border: '1px solid #d1d5db', padding: '8px 16px' }}>
                {companyData.reduce((sum, row) => sum + row.count, 0)}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );

  // Special table for gender with additional program breakdown
  const GenderTable = () => (
    <div>
      <h3 style={{ fontSize: '20px', fontWeight: 'bold', marginBottom: '16px', color: '#374151' }}>Gender Distribution</h3>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', border: '1px solid #d1d5db' }}>
          <thead>
            <tr style={{ backgroundColor: '#f9fafb' }}>
              <th style={{ border: '1px solid #d1d5db', padding: '8px 16px', textAlign: 'left', fontWeight: '600' }}>Gender</th>
              <th style={{ border: '1px solid #d1d5db', padding: '8px 16px', textAlign: 'left', fontWeight: '600' }}>Placed</th>
              <th style={{ border: '1px solid #d1d5db', padding: '8px 16px', textAlign: 'left', fontWeight: '600' }}>Unplaced</th>
              <th style={{ border: '1px solid #d1d5db', padding: '8px 16px', textAlign: 'left', fontWeight: '600' }}>Total</th>
              <th style={{ border: '1px solid #d1d5db', padding: '8px 16px', textAlign: 'left', fontWeight: '600' }}>ITBM</th>
              <th style={{ border: '1px solid #d1d5db', padding: '8px 16px', textAlign: 'left', fontWeight: '600' }}>DSDA</th>
            </tr>
          </thead>
          <tbody>
            {genderData.map((row, idx) => (
              <tr key={idx}>
                <td style={{ border: '1px solid #d1d5db', padding: '8px 16px' }}>{row.gender}</td>
                <td style={{ border: '1px solid #d1d5db', padding: '8px 16px' }}>
                  <button 
                    style={{ color: '#2563eb', cursor: 'pointer', textDecoration: 'underline', background: 'none', border: 'none' }}
                    onClick={() => showDetails(row.students.filter(s => s['Placed/Unplaced'] === 'Placed'), `${row.gender} - Placed Students`)}
                  >
                    {row.placed}
                  </button>
                </td>
                <td style={{ border: '1px solid #d1d5db', padding: '8px 16px' }}>
                  <button 
                    style={{ color: '#2563eb', cursor: 'pointer', textDecoration: 'underline', background: 'none', border: 'none' }}
                    onClick={() => showDetails(row.students.filter(s => s['Placed/Unplaced'] === 'Unplaced'), `${row.gender} - Unplaced Students`)}
                  >
                    {row.unplaced}
                  </button>
                </td>
                <td style={{ border: '1px solid #d1d5db', padding: '8px 16px', fontWeight: '600' }}>
                  <button 
                    style={{ color: '#059669', cursor: 'pointer', textDecoration: 'underline', background: 'none', border: 'none' }}
                    onClick={() => showDetails(row.students, `${row.gender} - All Students`)}
                  >
                    {row.total}
                  </button>
                </td>
                <td style={{ border: '1px solid #d1d5db', padding: '8px 16px' }}>{row.itbm}</td>
                <td style={{ border: '1px solid #d1d5db', padding: '8px 16px' }}>{row.dsda}</td>
              </tr>
            ))}
            <tr style={{ backgroundColor: '#e5e7eb', fontWeight: 'bold' }}>
              <td style={{ border: '1px solid #d1d5db', padding: '8px 16px' }}>Grand Total</td>
              <td style={{ border: '1px solid #d1d5db', padding: '8px 16px' }}>
                {genderData.reduce((sum, row) => sum + row.placed, 0)}
              </td>
              <td style={{ border: '1px solid #d1d5db', padding: '8px 16px' }}>
                {genderData.reduce((sum, row) => sum + row.unplaced, 0)}
              </td>
              <td style={{ border: '1px solid #d1d5db', padding: '8px 16px' }}>
                {genderData.reduce((sum, row) => sum + row.total, 0)}
              </td>
              <td style={{ border: '1px solid #d1d5db', padding: '8px 16px' }}>
                {genderData.reduce((sum, row) => sum + row.itbm, 0)}
              </td>
              <td style={{ border: '1px solid #d1d5db', padding: '8px 16px' }}>
                {genderData.reduce((sum, row) => sum + row.dsda, 0)}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );

  // Good Academics Table
  const GoodAcademicsTable = () => (
    <div>
      <h3 style={{ fontSize: '20px', fontWeight: 'bold', marginBottom: '16px', color: '#374151' }}>Students with Good Academics (&gt;60%)</h3>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', border: '1px solid #d1d5db' }}>
          <thead>
            <tr style={{ backgroundColor: '#f9fafb' }}>
              <th style={{ border: '1px solid #d1d5db', padding: '8px 16px', textAlign: 'left', fontWeight: '600' }}>Category</th>
              <th style={{ border: '1px solid #d1d5db', padding: '8px 16px', textAlign: 'left', fontWeight: '600' }}>Placed</th>
              <th style={{ border: '1px solid #d1d5db', padding: '8px 16px', textAlign: 'left', fontWeight: '600' }}>Unplaced</th>
              <th style={{ border: '1px solid #d1d5db', padding: '8px 16px', textAlign: 'left', fontWeight: '600' }}>Total</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style={{ border: '1px solid #d1d5db', padding: '8px 16px' }}>Students with &gt;60% in 10th, 12th & Graduation</td>
              <td style={{ border: '1px solid #d1d5db', padding: '8px 16px' }}>
                <button 
                  style={{ color: '#2563eb', cursor: 'pointer', textDecoration: 'underline', background: 'none', border: 'none' }}
                  onClick={() => showDetails(goodAcademicsData.students.filter(s => s['Placed/Unplaced'] === 'Placed'), 'Good Academics - Placed Students')}
                >
                  {goodAcademicsData.placed}
                </button>
              </td>
              <td style={{ border: '1px solid #d1d5db', padding: '8px 16px' }}>
                <button 
                  style={{ color: '#2563eb', cursor: 'pointer', textDecoration: 'underline', background: 'none', border: 'none' }}
                  onClick={() => showDetails(goodAcademicsData.students.filter(s => s['Placed/Unplaced'] === 'Unplaced'), 'Good Academics - Unplaced Students')}
                >
                  {goodAcademicsData.unplaced}
                </button>
              </td>
              <td style={{ border: '1px solid #d1d5db', padding: '8px 16px', fontWeight: '600' }}>
                <button 
                  style={{ color: '#059669', cursor: 'pointer', textDecoration: 'underline', background: 'none', border: 'none' }}
                  onClick={() => showDetails(goodAcademicsData.students, 'Good Academics - All Students')}
                >
                  {goodAcademicsData.total}
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );

  // Enhanced Student Details Modal with ALL columns
  const StudentDetails = () => {
    if (!selectedDetails) return null;

    const allColumns = getAllColumns();
    const displayColumns = allColumns.filter(col => col !== 'Sl. No.'); // Remove serial number for cleaner view

    return (
      <div style={{ 
        position: 'fixed', 
        top: 0, 
        left: 0, 
        right: 0, 
        bottom: 0, 
        backgroundColor: 'rgba(0,0,0,0.5)', 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        zIndex: 50,
        padding: '20px'
      }}>
        <div style={{ 
          backgroundColor: 'white', 
          borderRadius: '8px', 
          padding: '24px', 
          maxWidth: '95vw', 
          maxHeight: '90vh', 
          overflow: 'auto',
          position: 'relative'
        }}>
          <div style={{ 
            display: 'flex', 
            justifyContent: 'space-between', 
            alignItems: 'center', 
            marginBottom: '16px',
            position: 'sticky',
            top: '0',
            backgroundColor: 'white',
            zIndex: 1,
            borderBottom: '2px solid #e5e7eb',
            paddingBottom: '10px'
          }}>
            <h3 style={{ fontSize: '20px', fontWeight: 'bold', margin: 0 }}>{selectedDetails.title}</h3>
            <button 
              onClick={closeDetails}
              style={{ 
                fontSize: '24px', 
                color: '#6b7280', 
                cursor: 'pointer', 
                background: 'none', 
                border: 'none',
                padding: '5px 10px',
                borderRadius: '4px'
              }}
              onMouseOver={(e) => e.target.style.backgroundColor = '#f3f4f6'}
              onMouseOut={(e) => e.target.style.backgroundColor = 'transparent'}
            >
              ×
            </button>
          </div>
          
          <div style={{ marginBottom: '16px', fontSize: '14px', color: '#6b7280', fontWeight: '600' }}>
            Total Students: {selectedDetails.data.length}
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ 
              width: '100%', 
              borderCollapse: 'collapse', 
              border: '1px solid #d1d5db', 
              fontSize: '12px',
              backgroundColor: 'white'
            }}>
              <thead style={{ position: 'sticky', top: '0', backgroundColor: '#f9fafb', zIndex: 1 }}>
                <tr>
                  {displayColumns.map((column, idx) => (
                    <th key={idx} style={{ 
                      border: '1px solid #d1d5db', 
                      padding: '8px 6px', 
                      textAlign: 'left',
                      fontWeight: '600',
                      fontSize: '11px',
                      backgroundColor: '#f9fafb',
                      minWidth: column.length > 20 ? '150px' : 'auto',
                      maxWidth: '200px',
                      wordWrap: 'break-word'
                    }}>
                      {column}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {selectedDetails.data.map((student, idx) => (
                  <tr key={idx} style={{ ':hover': { backgroundColor: '#f9fafb' } }}>
                    {displayColumns.map((column, colIdx) => (
                      <td key={colIdx} style={{ 
                        border: '1px solid #d1d5db', 
                        padding: '6px 4px',
                        maxWidth: '200px',
                        wordWrap: 'break-word',
                        fontSize: '11px',
                        // Special styling for placement status
                        ...(column === 'Placed/Unplaced' && {
                          backgroundColor: student[column] === 'Placed' ? '#dcfce7' : '#fee2e2',
                          color: student[column] === 'Placed' ? '#166534' : '#991b1b',
                          fontWeight: '600'
                        }),
                        // Special styling for company
                        ...(column === 'Placed in Company' && student[column] !== 'Not Placed' && {
                          backgroundColor: '#dbeafe',
                          color: '#1e40af',
                          fontWeight: '500'
                        })
                      }}>
                        {student[column] || 'N/A'}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          
          {/* Export button */}
          <div style={{ marginTop: '16px', textAlign: 'center' }}>
            <button 
              onClick={() => {
                const csvContent = [
                  displayColumns.join(','),
                  ...selectedDetails.data.map(student => 
                    displayColumns.map(col => `"${student[col] || 'N/A'}"`).join(',')
                  )
                ].join('\n');
                
                const blob = new Blob([csvContent], { type: 'text/csv' });
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.style.display = 'none';
                a.href = url;
                a.download = `${selectedDetails.title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.csv`;
                document.body.appendChild(a);
                a.click();
                window.URL.revokeObjectURL(url);
              }}
              style={{ 
                padding: '8px 16px', 
                backgroundColor: '#059669', 
                color: 'white', 
                border: 'none', 
                borderRadius: '4px', 
                cursor: 'pointer',
                fontSize: '12px',
                fontWeight: '600'
              }}
            >
              Export to CSV
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f3f4f6', padding: '24px' }}>
      <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
        <h1 style={{ fontSize: '36px', fontWeight: 'bold', textAlign: 'center', marginBottom: '32px', color: '#374151' }}>
          SCIT MBA Student Placement Dashboard
        </h1>
        
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          
          {/* Company-wise Placement */}
          <TableChartContainer 
            table={<CompanyTable />}
            chart={<PieChartComponent data={companyChartData} title="Company Distribution" />}
            title="Company-wise Placement"
          />

          {/* Gender Distribution */}
          <TableChartContainer 
            table={<GenderTable />}
            chart={<BarChartComponent data={genderChartData} title="Gender Placement Analysis" />}
            title="Gender Distribution"
          />

          {/* Program-wise Distribution */}
          <TableChartContainer 
            table={
              <PivotTable 
                title="Program-wise Distribution"
                data={programData}
                columns={['Program', 'Placed', 'Unplaced', 'Total']}
                keyField="program"
              />
            }
            chart={<BarChartComponent data={programChartData} title="Program Placement Analysis" />}
            title="Program-wise Distribution"
          />

          {/* Major Specialization */}
          <TableChartContainer 
            table={
              <PivotTable 
                title="Major Specialization Distribution"
                data={majorSpecData}
                columns={['Specialization', 'Placed', 'Unplaced', 'Total']}
                keyField="specialization"
              />
            }
            chart={<BarChartComponent data={majorSpecChartData} title="Major Specialization Analysis" />}
            title="Major Specialization Distribution"
          />

          {/* Minor Specialization */}
          <TableChartContainer 
            table={
              <PivotTable 
                title="Minor Specialization Distribution"
                data={minorSpecData}
                columns={['Specialization', 'Placed', 'Unplaced', 'Total']}
                keyField="specialization"
              />
            }
            chart={<BarChartComponent data={minorSpecChartData} title="Minor Specialization Analysis" />}
            title="Minor Specialization Distribution"
          />

          {/* Graduation Background */}
          <TableChartContainer 
            table={
              <PivotTable 
                title="Graduation Background"
                data={graduationData}
                columns={['Course', 'Placed', 'Unplaced', 'Total']}
                keyField="course"
              />
            }
            chart={<PieChartComponent data={graduationChartData} title="Graduation Course Distribution" />}
            title="Graduation Background"
          />

          {/* IT/Non-IT Distribution */}
          <TableChartContainer 
            table={
              <PivotTable 
                title="IT/Non-IT Distribution"
                data={itData}
                columns={['Category', 'Placed', 'Unplaced', 'Total']}
              />
            }
            chart={<BarChartComponent data={itChartData} title="IT/Non-IT Placement Analysis" />}
            title="IT/Non-IT Distribution"
          />

          {/* Engineering/Non-Engineering Distribution */}
          <TableChartContainer 
            table={
              <PivotTable 
                title="Engineering/Non-Engineering Distribution"
                data={engineeringData}
                columns={['Category', 'Placed', 'Unplaced', 'Total']}
              />
            }
            chart={<BarChartComponent data={engineeringChartData} title="Engineering Background Analysis" />}
            title="Engineering/Non-Engineering Distribution"
          />

          {/* Work Experience Distribution */}
          <TableChartContainer 
            table={
              <PivotTable 
                title="Work Experience Distribution"
                data={workExpData}
                columns={['Experience Range', 'Placed', 'Unplaced', 'Total']}
                keyField="range"
              />
            }
            chart={<BarChartComponent data={workExpChartData} title="Experience vs Placement" />}
            title="Work Experience Distribution"
          />

          {/* Good Academics */}
          <TableChartContainer 
            table={<GoodAcademicsTable />}
            chart={<PieChartComponent data={academicsChartData} title="Good Academics Placement" />}
            title="Students with Good Academics (>60%)"
          />

        </div>

        {/* Student Details Modal */}
        <StudentDetails />
        
        {/* Refresh Button */}
        <div style={{ textAlign: 'center', marginTop: '32px' }}>
          <button 
            onClick={loadDataFromGoogleSheet}
            style={{ 
              padding: '12px 24px', 
              backgroundColor: '#2563eb', 
              color: 'white', 
              border: 'none', 
              borderRadius: '6px', 
              cursor: 'pointer',
              fontSize: '16px',
              fontWeight: '600'
            }}
          >
            Refresh Data from Google Sheet
          </button>
        </div>
      </div>
    </div>
  );
};

export default App;